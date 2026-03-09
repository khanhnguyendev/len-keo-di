# Backend Review: Phase 2 — Trips & Invites

**Author:** Claude (Backend Design & Review Agent)
**Date:** 2026-03-09
**Status:** Review complete
**Scope:** Trip CRUD, invite generation/deactivation, public preview, join flow, RLS, SQL functions, middleware

---

## 1. Overall Verdict: APPROVE with required fixes

Phase 2 is well-structured. Trip CRUD, invite generation/deactivation, the join flow via SQL function, and RLS policies are correctly implemented and align with the spec. Two issues need to be fixed before Phase 3 — one is a missing spec feature that Phase 3 depends on, and the other is a UX correctness gap in the join flow.

---

## 2. Critical Issues

**None.**

### Notes on SECURITY DEFINER usage (reviewed, no action needed)

`is_trip_member()` and `is_trip_owner()` in `supabase/migrations/20260309000200_create_trips_and_invites.sql:57-86` are `SECURITY DEFINER`. This is intentional and necessary — RLS policies on `trip_members` call these functions, so if they respected RLS, infinite recursion would occur. `SET search_path = public` mitigates search path hijacking. Standard Supabase pattern.

`can_read_profile()` in `supabase/migrations/20260309000150_profiles_shared_trip_read_policy.sql:8` uses `SECURITY INVOKER`, which is correct — it reads `trip_members` through RLS, which calls `is_trip_member` (DEFINER), avoiding recursion. The `to_regclass` guard for when `trip_members` doesn't exist yet is a nice defensive touch for migration ordering.

---

## 3. Non-Critical Improvements

### 3a. Trip creation is not atomic — orphaned trip possible

`src/app/api/trips/route.ts:88-115`

The trip insert and `trip_members` owner insert are two separate operations. If the second insert fails, an orphaned trip exists with no owner membership row. The code handles this with an error message, but the trip row persists.

**Recommendation:** For MVP this is acceptable (as SYSTEM_DESIGN.md acknowledges), but consider wrapping both in a Supabase RPC function for Phase 3+ to guarantee atomicity. Low risk at current scale.

### 3b. `GET /api/trips` uses two queries instead of one

`src/app/api/trips/route.ts:27-55`

The member count is fetched in a second query after the trip list. This works but could be a single query using Supabase's aggregation or a SQL function. Fine for MVP performance.

### 3c. Trip detail page fetches invites for all users

`src/app/trips/[tripId]/trip-detail-client.tsx:80-88`

The client component always fetches invites at `/api/trips/${tripId}/invites`, which is owner-only. For non-owner members, this will return a 403. The error is caught and displayed, but it would be cleaner to only fetch invites if the current user is the owner (pass a flag from the server component or check membership role first).

### 3d. Invite preview always shows both "Join Trip" and "Sign In" buttons

`src/app/invite/[token]/invite-preview-client.tsx:93-98`

Both buttons are shown simultaneously. The UX spec says: show "Sign in to join" if unauth, or "Join Trip" if auth. The current implementation doesn't check auth state on the client before rendering. The fallback (401 -> redirect to login) works, but the UX is slightly confusing.

### 3e. `errorResponse` is duplicated in every route file

All 6 API route files define their own `errorResponse` helper. Consider extracting to a shared `lib/api-response.ts` utility. This will get worse as Phase 3+ adds more route files.

### 3f. `trip_invites_token_idx` is redundant

`supabase/migrations/20260309000200_create_trips_and_invites.sql:49`

The `token` column already has a `UNIQUE` constraint (line 39), which implicitly creates a unique index. The explicit `CREATE INDEX` creates a redundant non-unique index. Harmless but wastes space.

---

## 4. Spec Mismatches

### 4a. PATCH `/api/trips/:tripId` missing `selected_date_option_id` and `selected_destination_option_id` — PHASE 3 BLOCKER

**Files:** `src/lib/validation.ts:12-20`, `src/app/api/trips/[tripId]/route.ts:151-167`

The `updateTripSchema` only allows `name`, `description`, and `status`. The API_SPEC.md explicitly requires:

- `selected_date_option_id`: UUID or null
- `selected_destination_option_id`: UUID or null

These are needed for the trip owner to finalize voted-on dates/destinations (Phase 3/4). The `updatePayload` construction in the route handler also doesn't include these fields.

**Required fix:** Add these fields to the Zod schema and the update handler, with validation that the referenced option belongs to the trip.

### 4b. Trip update RLS uses `created_by` instead of membership role check

`supabase/migrations/20260309000200_create_trips_and_invites.sql:188-191`

The UPDATE policy checks `created_by = auth.uid()` directly rather than using `is_trip_owner()`. Both produce the same result for now (the owner is always the creator), but diverge if ownership transfer were ever added. Acceptable for MVP.

### 4c. `join_trip_by_token` already-member response doesn't enable client redirect

The API correctly returns `409 CONFLICT` per API_SPEC.md when a user is already a member. However, the UX spec (section 6.1) says "redirect them directly to the Workspace." The `trip_id` is available from the SQL function's `already_member` result but is not included in the 409 error response body. The client cannot redirect the user to the workspace.

**Suggestion:** Either change the already-member case to return `200` with `{ data: { trip_id, already_member: true } }`, or include `trip_id` in the 409 response body so the client can redirect.

---

## 5. Required Fixes Before Phase 3

| # | Item | Priority | Effort |
|---|---|---|---|
| 1 | **Add `selected_date_option_id` and `selected_destination_option_id` to `updateTripSchema` and PATCH handler** — without this, the trip owner cannot finalize date/destination votes, which is core Phase 3/4 functionality | **Blocker** | Small |
| 2 | **Return `trip_id` in the already-member join response** — either change 409 to 200 with `already_member: true`, or include `trip_id` in the error body so the client can redirect to the workspace | High | Trivial |
| 3 | Extract `errorResponse` into a shared utility to reduce duplication across all API routes (will grow worse in Phase 3+) | Medium | Small |
| 4 | Conditionally fetch/render invites section in trip detail only for owners | Low | Small |
| 5 | Remove redundant `trip_invites_token_idx` index | Low | Trivial |

---

## 6. Files Reviewed

### New API Routes
- `src/app/api/trips/route.ts` — GET (list), POST (create)
- `src/app/api/trips/[tripId]/route.ts` — GET (detail), PATCH (update)
- `src/app/api/trips/[tripId]/invites/route.ts` — GET (list), POST (generate)
- `src/app/api/trips/[tripId]/invites/[inviteId]/route.ts` — PATCH (deactivate/reactivate)
- `src/app/api/invites/[token]/preview/route.ts` — GET (public preview)
- `src/app/api/invites/[token]/join/route.ts` — POST (join trip)

### New Lib Helpers
- `src/lib/membership.ts` — `checkMembership()`, `checkOwnership()`
- `src/lib/validation.ts` — added `createTripSchema`, `updateTripSchema`, `updateInviteSchema`

### New Migrations
- `supabase/migrations/20260309000150_profiles_shared_trip_read_policy.sql` — co-member profile read RLS
- `supabase/migrations/20260309000200_create_trips_and_invites.sql` — trips, trip_members, trip_invites tables; RLS; SQL functions

### New/Modified Pages
- `src/app/dashboard/page.tsx` — updated to use DashboardClient
- `src/app/dashboard/dashboard-client.tsx` — trip list + create form
- `src/app/trips/[tripId]/page.tsx` — trip workspace page
- `src/app/trips/[tripId]/trip-detail-client.tsx` — trip detail + invite management
- `src/app/invite/[token]/page.tsx` — public invite page
- `src/app/invite/[token]/invite-preview-client.tsx` — preview + join client

### Modified Files
- `src/middleware.ts` — added `/trips` to protected paths

---

## 7. Summary

Phase 2 is solid. The SQL functions (`get_invite_preview`, `join_trip_by_token`) are well-designed with proper `SECURITY DEFINER`, exception handling, and race condition protection (`unique_violation` catch). RLS policies are comprehensive and correct. The only structural blocker for Phase 3 is the missing `selected_*_option_id` fields in the trip update endpoint. Fix that and item #2, and Phase 3 is unblocked.
