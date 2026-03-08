# Backend Review of Gemini UX Findings

**Author:** Claude (Backend Design & Review Agent)
**Date:** 2026-03-09
**Status:** Review complete — pending team approval before implementation

---

## 1. Executive Summary

Gemini's UX analysis is solid and identifies real gaps. Most findings map directly to missing backend states, business rules, or schema columns that our current skeleton docs don't cover. The engineering docs (ARCHITECTURE.md, SYSTEM_DESIGN.md, DATABASE_SCHEMA.md, API_SPEC.md) are currently too thin to implement from — they need to be expanded regardless of Gemini's findings. This review converts Gemini's UX observations into concrete backend decisions and identifies exactly what must be documented before Codex starts writing code.

**Key takeaway:** The biggest backend risk is not missing features — it's the absence of defined states and transitions (trip lifecycle, vote finalization, settlement marking). Without these, Codex will either guess or block.

---

## 2. Gemini Findings Classified by Priority

### 2a. Must-Fix for MVP

| # | Gemini Finding | Backend Impact | Why Must-Fix |
|---|---|---|---|
| 1 | **No "Decision States" for voting** — no way to finalize a date or destination | Requires `status` column on `trips` table (e.g., `planning`, `confirmed`) and a `selected` boolean or `selected_option_id` FK on date/destination option tables. Requires a Trip Owner–only API endpoint to finalize. | Without this, the trip has no lifecycle. Every screen that says "confirmed date" has no data to render. |
| 2 | **Dashboard naming ambiguity** — "Dashboard" vs "Trip Dashboard" | Not a backend schema issue, but API route naming matters. Must clarify: `/api/trips` (list) vs `/api/trips/:id` (workspace). | Codex needs unambiguous route names before building. |
| 3 | **Expense vs. Settlement confusion** — unclear if separate views | Settlement is a **computed read** (no table), not a separate write entity. Must be documented as a derived API endpoint (`GET /api/trips/:id/settlement`) that computes from `expenses` + `expense_participants`. | Codex needs to know settlement is compute-only, not a stored entity. |
| 4 | **Empty states for trips, dates, destinations, expenses** | Not a schema change, but API responses must define empty-state shapes. Each list endpoint must return `[]` cleanly, and the settlement endpoint must return a clear "no expenses" response. | Without defined empty responses, frontend will break or show undefined states. |
| 5 | **Invite link behavior undefined** — expiry, single-use vs. multi-use | Requires concrete columns on `trip_invites`: `expires_at` (nullable timestamp), `is_active` (boolean). Business rule: invites are multi-use by default, no expiry in MVP, but can be deactivated by Trip Owner. | Codex cannot build the invite join flow without knowing the validation rules. |

### 2b. Good for MVP but Optional

| # | Gemini Finding | Backend Impact | Notes |
|---|---|---|---|
| 6 | **"Mark as Paid" toggle for settlements** | Adds a `settlement_payments` table or a `paid` boolean on a settlement-tracking record. Simple approach: a `settlement_marks` table with `(trip_id, from_user_id, to_user_id, marked_paid_at)`. | High UX value, low backend cost. Recommend including if time permits. |
| 7 | **Profile setup clarity** — what fields from Google/email | Profile table needs defined columns: `display_name`, `avatar_url` (from Google), `email`. For email-only users, `display_name` defaults to email prefix. No emoji/avatar picker in MVP. | Low effort to document; helps frontend know what to render. |
| 8 | **Low-friction invite landing** — show trip info before login | Requires a **public** (unauthenticated) endpoint: `GET /api/invites/:token/preview` returning `{ trip_name, description, member_count }`. No sensitive data exposed. | Nice UX improvement. Small backend surface area. Requires a new RLS policy for the read. |

### 2c. Post-MVP

| # | Gemini Finding | Backend Impact | Notes |
|---|---|---|---|
| 9 | **Notifications / "Last Activity" indicator** | Requires a notifications system or activity log table, plus a delivery mechanism (email, push, or in-app). | Too much scope for MVP. Can be revisited once core flows are stable. |
| 10 | **Onboarding / "First Trip" templates** | Seed data or a template system. Could be frontend-only (hardcoded example UI) or backend (template trips). | Frontend-only approach is fine for MVP; no backend work needed. |
| 11 | **Voter fatigue — surfacing unresolved votes** | Computed query: "options I haven't voted on yet." Could be a query param on existing endpoints (`?voted_by_me=false`). | Nice optimization but not blocking. Frontend can compute this client-side from existing data. |
| 12 | **Mobile date picker UX** | Pure frontend concern. No backend impact. | — |
| 13 | **Advanced invite flow (view read-only before join)** | Beyond the preview endpoint in #8, a full read-only trip view for non-members would require new RLS policies and a "viewer" role. | Too complex for MVP. The preview endpoint (#8) is sufficient. |

---

## 3. Backend Decisions Needed

### 3.1 Trip Lifecycle States

**Decision:** Add a `status` enum to the `trips` table.

```
enum trip_status: 'planning' | 'confirmed' | 'archived'
```

- Default: `planning`
- Transition `planning` → `confirmed`: Trip Owner calls `PATCH /api/trips/:id` with `{ status: 'confirmed' }`
- Transition `confirmed` → `archived`: Trip Owner only. Post-MVP (or simple MVP inclusion).
- **Business rule:** Voting remains open regardless of status in MVP. Confirming a trip doesn't lock votes — it just signals "we decided." This keeps the backend simple.
- **Business rule:** When status changes to `confirmed`, the Trip Owner should also set `selected_date_option_id` and/or `selected_destination_option_id` on the trip.

### 3.2 Finalization of Votes

**Decision:** Add nullable FK columns to `trips`:

```sql
selected_date_option_id      UUID REFERENCES trip_date_options(id)
selected_destination_option_id UUID REFERENCES destination_options(id)
```

- These are set by Trip Owner via `PATCH /api/trips/:id`.
- No auto-selection based on vote count in MVP. The Trip Owner makes the call.
- Frontend can highlight the "leading" option, but the backend just stores the owner's explicit choice.

### 3.3 Settlement Model

**Decision:** Settlement is **compute-only** in MVP.

- No `settlements` table.
- `GET /api/trips/:id/settlement` runs the calculation on read:
  1. Fetch all expenses + participants for the trip.
  2. For each expense, compute each participant's equal share.
  3. Aggregate net balances per member.
  4. Return a list of directed payments: `[{ from, to, amount }]`.
- **Optimization:** For MVP, no debt simplification (min-cash-flow algorithm). Just list raw net balances. Simplification is post-MVP.

### 3.4 Invite Behavior

**Decision:**
- Invites are **multi-use** (any number of people can use the same link).
- Invites **do not expire** in MVP (no `expires_at` enforcement, but keep the column nullable for future use).
- Trip Owner can **deactivate** an invite (`PATCH /api/trips/:id/invites/:invite_id` with `{ is_active: false }`).
- Invite token is a random UUID or nanoid stored in `trip_invites.token`.

### 3.5 Soft Delete / Member Removal

**Decision for MVP:** No member removal and no expense deletion.
- A trip member, once joined, stays a member.
- An expense, once created, cannot be deleted.
- This avoids complex cascade logic for votes and settlements.
- Post-MVP: Add soft delete (`deleted_at` columns) and re-computation logic.

### 3.6 Profile Fields

**Decision:** The `profiles` table stores:

| Column | Type | Source |
|---|---|---|
| `id` | UUID (= auth.users.id) | Supabase Auth |
| `email` | text | Supabase Auth |
| `display_name` | text | Google: full name. Email: prefix before `@`. Editable by user. |
| `avatar_url` | text, nullable | Google: profile photo URL. Email: null. |
| `created_at` | timestamptz | Auto |
| `updated_at` | timestamptz | Auto |

No emoji picker, no custom avatar upload in MVP.

### 3.7 Real-time

**Decision:** No Supabase Realtime subscription requirement for MVP.
- The PRD explicitly lists "Realtime collaborative editing" as out of scope.
- Frontend uses standard data fetching (SWR/React Query or Next.js server actions) with manual refresh or optimistic updates.
- Post-MVP: Add Supabase Realtime subscriptions for votes and expenses.

---

## 4. Required Doc Changes

| Document | What to Add | Priority |
|---|---|---|
| **DATABASE_SCHEMA.md** | Full column definitions for all 10 tables, types, constraints, FKs, defaults. Add `status`, `selected_date_option_id`, `selected_destination_option_id` to `trips`. Define `profiles` columns. | **Critical — blocks Codex** |
| **API_SPEC.md** | Full endpoint list with methods, paths, request/response shapes, auth requirements, error codes. Include `GET /api/invites/:token/preview` (public), `GET /api/trips/:id/settlement` (computed). | **Critical — blocks Codex** |
| **SYSTEM_DESIGN.md** | Expand with: module descriptions, trip lifecycle state machine, settlement computation logic, invite validation rules, RLS policy summary. | **Critical — blocks Codex** |
| **ARCHITECTURE.md** | Expand with: directory structure, data flow (client → API route → Supabase), auth middleware pattern, error handling pattern. | **High — needed early** |
| **UX_FLOW.md** | Add: empty state definitions, trip status indicators, invite landing states, settlement display rules. (Gemini's responsibility, but backend should provide the state definitions.) | **Medium — Gemini owns** |
| **PRD.md** | Add decision states to "Date Voting" and "Destination Voting" sections. Add invite expiry business rule. Add settlement "compute-only" note. | **Medium** |

---

## 5. Answers to Gemini's Backend Clarification Questions

### Q1: Do invite links expire?

**Answer:** No, invite links do not expire in MVP. They remain valid until the Trip Owner deactivates them. The schema will include a nullable `expires_at` column for future use, but MVP logic ignores it. If an invite's `is_active` is false, the link returns an "invite no longer valid" error.

### Q2: Will voting and expense list update in real-time?

**Answer:** No. MVP does not use Supabase Realtime. Data is fetched on page load and on user actions (submit vote → refetch list). This is explicitly out of scope per the PRD. The UX should not promise real-time updates. Standard fetch-on-action is sufficient for groups of 3-10 people. Post-MVP can add Realtime subscriptions with minimal backend changes since Supabase supports this natively.

### Q3: What happens to votes and settlements if a member is removed or an expense is deleted?

**Answer:** MVP does not support member removal or expense deletion. Once a member joins, they stay. Once an expense is created, it persists. This eliminates cascade complexity. The settlement calculation always operates on the full set of current expenses. Post-MVP can add soft delete with `deleted_at` columns and filtered queries.

### Q4: What profile fields are captured from Google/Email?

**Answer:**
- **Google login:** `display_name` (from Google profile name), `avatar_url` (from Google profile photo), `email`.
- **Email login:** `display_name` (defaults to the portion before `@`), `avatar_url` (null), `email`.
- Users can edit their `display_name` later via `PATCH /api/profile`.
- No emoji picker or custom avatar upload in MVP.

---

## 6. Implementation-Ready Scope for Codex

The following items are well-defined enough to implement now, **after** the doc updates listed in Section 4 are completed:

### Ready to Build

1. **Database migrations** — All tables with full column definitions (pending DATABASE_SCHEMA.md expansion)
2. **Supabase Auth setup** — Email + Google providers, `profiles` table with trigger on `auth.users` insert
3. **RLS policies** — Per-table access rules based on `trip_members` and `auth.uid()`
4. **CRUD API routes:**
   - `POST /api/trips` — create trip
   - `GET /api/trips` — list my trips
   - `GET /api/trips/:id` — get trip detail (members only)
   - `PATCH /api/trips/:id` — update trip (owner only, includes status + selected options)
   - `POST /api/trips/:id/invites` — generate invite (owner only)
   - `GET /api/invites/:token/preview` — public, returns trip name + member count
   - `POST /api/invites/:token/join` — join trip
   - CRUD for date options, date votes, destination options, destination votes
   - CRUD for expenses + expense participants
   - `GET /api/trips/:id/settlement` — computed settlement

### NOT Ready to Build (Needs More Design)

- Notification system (post-MVP)
- Real-time subscriptions (post-MVP)
- Member removal + expense deletion (post-MVP)
- Debt simplification algorithm (post-MVP)
- "Mark as Paid" feature (optional MVP — needs UX spec from Gemini first)

---

## 7. Handoff Note for Codex

```
- Current status: Backend design review complete. UX findings analyzed and converted to backend decisions.
- Completed work:
  - Classified all Gemini UX findings by MVP priority
  - Defined trip lifecycle states (planning → confirmed → archived)
  - Defined vote finalization model (Trip Owner explicit selection, no auto-pick)
  - Defined settlement as compute-only (no stored table)
  - Defined invite behavior (multi-use, no expiry, deactivatable)
  - Defined profile fields and defaults
  - Decided against member removal and expense deletion in MVP
  - Decided against Supabase Realtime in MVP
  - Answered all 4 backend clarification questions from Gemini
- Files updated:
  - docs/04-reviews/BACKEND_REVIEW_OF_UX_FINDINGS.md (this file — NEW)
- Key decisions made:
  - Trip status enum: planning | confirmed | archived
  - Vote finalization: owner-driven, not auto-computed
  - Settlement: read-time computation, no stored records
  - Invites: multi-use, no expiry, deactivatable by owner
  - No soft delete in MVP
  - No Realtime in MVP
  - Profile: display_name + avatar_url + email, auto-populated from auth provider
- Next owner: Claude (self) — must expand DATABASE_SCHEMA.md, API_SPEC.md, SYSTEM_DESIGN.md, ARCHITECTURE.md BEFORE handing to Codex
- Next task: Expand the four engineering skeleton docs into implementation-ready specifications, incorporating all decisions from this review
- Blocked on: Team approval of the decisions in this document
```

---

## Appendix: Decision Summary Table

| Decision | Choice | Rationale |
|---|---|---|
| Trip lifecycle | `planning` → `confirmed` → `archived` | Simplest state machine that solves "endless planning" problem |
| Vote finalization | Trip Owner manually selects | Avoids tie-breaking logic; owner is accountable |
| Settlement storage | Compute-only, no table | Fewer writes, no sync issues, always accurate |
| Invite expiry | No expiry in MVP | Simplicity; nullable column preserves future option |
| Member removal | Not supported in MVP | Avoids cascade complexity in votes + expenses |
| Expense deletion | Not supported in MVP | Settlement accuracy without recomputation edge cases |
| Real-time | Not in MVP | PRD out-of-scope; standard fetch is fine for 3-10 users |
| Profile fields | display_name, avatar_url, email | Minimum viable identity for all UI contexts |
| "Mark as Paid" | Optional MVP (needs Gemini spec) | High UX value, low backend cost, but needs design |
