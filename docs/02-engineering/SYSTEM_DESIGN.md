# System Design

## Document Status
- Status: Implementation-ready
- Decisions from: BACKEND_REVIEW_OF_UX_FINDINGS.md

## Module Overview

The system is organized into 8 modules. Each module maps to a feature area in the PRD and a set of API routes.

| Module | Responsibility | Tables | Key Routes |
|---|---|---|---|
| Authentication | Login, logout, session management | `auth.users` (Supabase-managed) | `/auth/callback` |
| Profile | User identity and display | `profiles` | `/api/profile` |
| Trip Management | Create, read, update trips | `trips`, `trip_members` | `/api/trips`, `/api/trips/:id` |
| Invite Handling | Generate, validate, join via invites | `trip_invites`, `trip_members` | `/api/trips/:id/invites`, `/api/invites/:token/*` |
| Date Voting | Propose dates and vote | `trip_date_options`, `trip_date_votes` | `/api/trips/:id/date-options` |
| Destination Voting | Propose destinations and vote | `destination_options`, `destination_votes` | `/api/trips/:id/destination-options` |
| Expense Management | Record shared expenses | `expenses`, `expense_participants` | `/api/trips/:id/expenses` |
| Settlement | Compute who owes whom | (none — computed from expenses) | `/api/trips/:id/settlement` |

---

## Module Details

### 1. Authentication

**Provider:** Supabase Auth.

**Supported methods:**
- Email (magic link or password — Supabase configuration choice; recommend magic link for MVP simplicity)
- Google OAuth

**Flow:**
1. Frontend calls Supabase Auth SDK (`signInWithOAuth` or `signInWithOtp`).
2. Supabase handles the OAuth/email flow and redirects to `/auth/callback`.
3. The callback route handler exchanges the code for a session using `supabase.auth.exchangeCodeForSession()`.
4. Session is stored in HTTP-only cookies (Supabase's `@supabase/ssr` handles this).
5. On the database side, the `on_auth_user_created` trigger fires and creates a `profiles` row.

**Auth middleware pattern:**
Every protected API route must:
1. Create a Supabase server client using `createServerClient` from `@supabase/ssr`.
2. Call `supabase.auth.getUser()` to validate the session.
3. If no user: return `401 { error: { code: "UNAUTHORIZED" } }`.
4. Pass `user.id` to downstream logic.

**Implementation note:** Create a shared utility (e.g., `src/lib/supabase/server.ts`) that exports a function to create the server client from cookies. Create a helper (e.g., `src/lib/auth.ts`) that wraps the "get user or 401" pattern.

### 2. Profile

**Purpose:** Store display identity for users. Separate from `auth.users` to allow app-specific fields and direct querying without touching the auth schema.

**Auto-creation:** The `on_auth_user_created` database function fires on `INSERT` to `auth.users` and populates:
- `display_name` from Google profile name, or email prefix for email users.
- `avatar_url` from Google profile photo, or null.
- `email` from auth email.

**Editable fields in MVP:** `display_name` only.

**Where profiles are used:** Any API response that includes user info (members list, expense payer, vote proposer) should join to `profiles` to include `display_name` and `avatar_url`.

### 3. Trip Management

**Trip creation flow:**
1. Validate request body (name required, description optional).
2. Insert into `trips` with `status = 'planning'`, `created_by = auth.uid()`.
3. Insert into `trip_members` with `role = 'owner'`, `user_id = auth.uid()`.
4. Return the created trip.

Both inserts must happen in the same operation. Use a Supabase transaction (via `rpc` calling a database function) or rely on the API route to do both inserts sequentially with proper error handling (if the second fails, the trip row is orphaned — acceptable risk for MVP given the low volume, but a DB function is cleaner).

**Trip update flow (PATCH):**
- Only the trip owner can update.
- Updatable fields: `name`, `description`, `status`, `selected_date_option_id`, `selected_destination_option_id`.
- Status transitions are validated: `planning` → `confirmed` → `archived`. No backwards transitions. Invalid transitions return `400`.
- When setting `selected_date_option_id` or `selected_destination_option_id`, validate that the referenced option belongs to this trip. Return `400` if not.

**Trip listing (GET /api/trips):**
- Query: select all trips where a `trip_members` row exists for `auth.uid()`.
- Include `member_count` (count of `trip_members` for each trip).
- Order by `created_at DESC`.

**Trip detail (GET /api/trips/:id):**
- Verify membership first.
- Return trip data with an embedded `members` array (join `trip_members` to `profiles`).

### 4. Invite Handling

**Invite generation:**
- Owner-only action.
- Generate a random token. Use `nanoid` (21 chars, URL-safe) or `crypto.randomUUID()`.
- Insert into `trip_invites` with `is_active = TRUE`, `expires_at = NULL`.
- Return the token. Frontend constructs the full URL.

**Invite preview (public):**
- No auth required.
- Look up `trip_invites` by `token` where `is_active = TRUE`.
- Join to `trips` to get `name` and `description`.
- Count `trip_members` for `member_count`.
- Return `{ trip_name, description, member_count }`.
- If token not found or inactive: return `404`.

**Join flow:**
1. Validate token exists and `is_active = TRUE`. If not: `404`.
2. Check if user is already a member. If yes: `409 CONFLICT`.
3. Insert into `trip_members` with `role = 'member'`.
4. Return `trip_id`.

**Deactivation:**
- Owner sends `PATCH` with `{ is_active: false }`.
- Subsequent join attempts with this token return `404`.
- Reactivation is allowed (owner sends `{ is_active: true }`).

**MVP simplifications:**
- No expiry enforcement. `expires_at` column exists but is always NULL and not checked.
- No use limit. The same token can be used by any number of users.
- No invite deletion. Deactivation is sufficient.

### 5. Date Voting

**Adding a date option:**
- Any trip member can add.
- Validate: `start_date` and `end_date` are valid dates, `end_date >= start_date`.
- `proposed_by` is set to `auth.uid()`.

**Listing date options:**
- Return all options for the trip.
- For each option, include:
  - `vote_count`: count of votes.
  - `voted_by_me`: whether `auth.uid()` has voted.
  - `is_selected`: whether `trips.selected_date_option_id` matches.
- Use a single query with joins/subqueries or do it in two queries (options + votes). Single query preferred.

**Voting:**
- POST to vote: insert into `trip_date_votes`. Unique constraint on `(date_option_id, user_id)` prevents duplicates. If violated, return `409`.
- DELETE to unvote: delete the row where `date_option_id` and `user_id = auth.uid()`. If no row, return `404`.

**No deletion of options in MVP.**

### 6. Destination Voting

Mirrors date voting exactly, with `destination_options` and `destination_votes` tables. Same patterns:
- Any member can add options (`name` required, `description` optional).
- Vote/unvote via POST/DELETE.
- List includes `vote_count`, `voted_by_me`, `is_selected`.

### 7. Expense Management

**Adding an expense:**
1. Validate: `amount > 0`, `paid_by` is a trip member, all `participant_ids` are trip members, at least one participant.
2. Insert into `expenses`.
3. Insert into `expense_participants` for each participant.
4. Both operations should be atomic. Use a Supabase RPC (database function) or sequential inserts with error handling.

**Listing expenses:**
- Return all expenses for the trip, ordered by `created_at DESC`.
- For each expense, include:
  - `paid_by`: joined to `profiles` for `display_name` and `avatar_url`.
  - `participants`: array of `{ user_id, display_name }`.

**MVP simplifications:**
- No expense editing.
- No expense deletion.
- Single currency (no currency field).

### 8. Settlement Calculation

**This module has no table. It is a computation performed at read time.**

**Algorithm:**
```
Input: all expenses for a trip, with their participants

1. Initialize a balance map: { user_id → net_balance }, default 0 for all trip members.

2. For each expense:
   a. share = expense.amount / count(participants)
   b. For the payer: balance[payer] += expense.amount  (they paid this much)
   c. For each participant: balance[participant] -= share  (they owe this much)

3. Net balance per member = total_paid - total_owed.
   Positive balance = is owed money.
   Negative balance = owes money.

4. Generate payments (simple greedy):
   a. Separate members into creditors (positive balance) and debtors (negative balance).
   b. Sort creditors descending by amount, debtors ascending (most negative first).
   c. While there are unsettled balances:
      - Take the largest creditor and largest debtor.
      - Transfer amount = min(creditor_balance, abs(debtor_balance)).
      - Record payment: { from: debtor, to: creditor, amount: transfer }.
      - Adjust both balances.
      - Remove anyone with balance == 0.
```

**Note:** This greedy approach may not produce the minimum number of transactions (that requires the NP-hard min-cash-flow algorithm). For MVP with 3-10 people, the greedy approach is sufficient and produces correct results (everyone ends up at zero).

**Implementation:** This can be a pure function in `src/lib/settlement.ts` that takes an array of expenses with participants and returns `{ balances, payments }`. The API route handler calls this function.

**Rounding:** Use `Math.round(amount * 100) / 100` for 2 decimal places. Accept tiny rounding discrepancies (< $0.01) as a known MVP limitation.

---

## Trip Lifecycle State Machine

```
                      ┌──────────────┐
                      │   planning   │ (default on creation)
                      └──────┬───────┘
                             │ PATCH { status: "confirmed" }
                             │ (owner only)
                             ▼
                      ┌──────────────┐
                      │  confirmed   │
                      └──────┬───────┘
                             │ PATCH { status: "archived" }
                             │ (owner only)
                             ▼
                      ┌──────────────┐
                      │   archived   │
                      └──────────────┘
```

**Rules:**
- Only forward transitions allowed: `planning` → `confirmed` → `archived`.
- Only the trip owner can change status.
- Voting and expense creation remain functional in all states (MVP simplification — no locking).
- Confirming a trip is a signal, not a lock. The owner typically sets `selected_date_option_id` and `selected_destination_option_id` at the same time.

---

## Data Access Patterns

### RLS vs. Application-Level Checks

Both layers enforce access:

1. **RLS (database layer):** Supabase RLS policies ensure that even if application code has a bug, users cannot access data from trips they don't belong to. Every table has policies scoped to trip membership.

2. **Application layer (API routes):** Route handlers check membership explicitly before performing operations. This provides clear error messages (`403 FORBIDDEN`) and avoids silent empty results from RLS filtering.

**Recommendation:** Implement both. RLS is the safety net. Application checks are the user-facing control.

### Common Query Patterns

**"Is this user a member of this trip?"**
```sql
SELECT 1 FROM trip_members WHERE trip_id = $1 AND user_id = $2 LIMIT 1
```

**"Is this user the owner of this trip?"**
```sql
SELECT 1 FROM trip_members WHERE trip_id = $1 AND user_id = $2 AND role = 'owner' LIMIT 1
```
Or alternatively: `SELECT 1 FROM trips WHERE id = $1 AND created_by = $2`.

**"List my trips with member count"**
```sql
SELECT t.*, COUNT(tm2.id) AS member_count
FROM trips t
JOIN trip_members tm ON tm.trip_id = t.id AND tm.user_id = $1
JOIN trip_members tm2 ON tm2.trip_id = t.id
GROUP BY t.id
ORDER BY t.created_at DESC
```

**"Date options with vote counts for a trip"**
```sql
SELECT
  tdo.*,
  COUNT(tdv.id) AS vote_count,
  BOOL_OR(tdv.user_id = $2) AS voted_by_me,
  (t.selected_date_option_id = tdo.id) AS is_selected
FROM trip_date_options tdo
LEFT JOIN trip_date_votes tdv ON tdv.date_option_id = tdo.id
JOIN trips t ON t.id = tdo.trip_id
WHERE tdo.trip_id = $1
GROUP BY tdo.id, t.selected_date_option_id
ORDER BY tdo.created_at ASC
```

---

## Error Handling Pattern

All API route handlers follow the same structure:

```typescript
export async function POST(request: Request, { params }: { params: { tripId: string } }) {
  // 1. Auth check
  const { user, error: authError } = await getAuthUser(request)
  if (authError) return Response.json({ error: { code: 'UNAUTHORIZED', message: '...' } }, { status: 401 })

  // 2. Parse and validate body
  const body = await request.json()
  const validation = validateSchema(body)
  if (!validation.ok) return Response.json({ error: { code: 'VALIDATION_ERROR', message: '...' } }, { status: 400 })

  // 3. Authorization check (membership, ownership)
  const isMember = await checkMembership(params.tripId, user.id)
  if (!isMember) return Response.json({ error: { code: 'FORBIDDEN', message: '...' } }, { status: 403 })

  // 4. Business logic
  const result = await doTheThing(...)
  if (result.error) return Response.json({ error: { code: '...', message: '...' } }, { status: ... })

  // 5. Success response
  return Response.json({ data: result.data }, { status: 201 })
}
```

---

## Shared Utilities

Codex should create these shared modules:

| File | Purpose |
|---|---|
| `src/lib/supabase/server.ts` | Creates a Supabase server client from request cookies. Used by all API routes. |
| `src/lib/supabase/admin.ts` | Creates a Supabase admin client (secret key). Used only for operations that bypass RLS (e.g., profile trigger setup, if not using SQL). |
| `src/lib/auth.ts` | `getAuthUser(request)` — extracts and validates the current user. Returns user or error. |
| `src/lib/membership.ts` | `checkMembership(tripId, userId)`, `checkOwnership(tripId, userId)` — reusable guards. |
| `src/lib/settlement.ts` | Pure function: takes expenses array, returns `{ balances, payments }`. |
| `src/lib/validation.ts` | Reusable validation helpers (or use Zod schemas). |

---

## What Is Explicitly NOT in MVP

| Feature | Reason |
|---|---|
| Supabase Realtime subscriptions | PRD out-of-scope. Frontend uses fetch-on-action. |
| Member removal | Avoids cascade complexity on votes and expenses. |
| Expense deletion or editing | Settlement always computed from full dataset. No recomputation edge cases. |
| Soft delete (`deleted_at` columns) | No deletion means no soft delete needed. |
| Debt simplification (min-cash-flow) | Greedy algorithm is sufficient for 3-10 people. |
| Multi-currency | Single currency assumed. No `currency` column. |
| File uploads (avatar, receipts) | `avatar_url` comes from Google only. No custom uploads. |
| Notifications | No email, push, or in-app notifications. |
| "Mark as Paid" for settlements | Needs UX design from Gemini before implementation. |
