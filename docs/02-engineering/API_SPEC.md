# API Specification

## Document Status
- Status: Implementation-ready
- Framework: Next.js App Router (Route Handlers)
- Auth: Supabase Auth (JWT via cookies)
- Decisions from: BACKEND_REVIEW_OF_UX_FINDINGS.md

## Conventions

### Route Structure
All API routes live under `src/app/api/`. Next.js App Router file convention:
```
src/app/api/trips/route.ts              → GET /api/trips, POST /api/trips
src/app/api/trips/[tripId]/route.ts     → GET /api/trips/:tripId, PATCH /api/trips/:tripId
```

### Authentication
- All routes are **protected** (require valid Supabase session) unless marked **public**.
- Auth check: create a Supabase server client from the request cookies, call `supabase.auth.getUser()`. If no user, return `401`.
- Trip membership check: query `trip_members` for `(trip_id, user_id)`. If not a member, return `403`.
- Trip owner check: query `trip_members` for `(trip_id, user_id, role = 'owner')` OR check `trips.created_by`. If not owner, return `403`.

### Response Format
All responses use JSON. Consistent shape:

**Success (single item):**
```json
{ "data": { ... } }
```

**Success (list):**
```json
{ "data": [ ... ] }
```

**Error:**
```json
{ "error": { "code": "ERROR_CODE", "message": "Human-readable message" } }
```

### Common Error Codes
| HTTP | Code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Invalid request body or params |
| 401 | `UNAUTHORIZED` | No valid session |
| 403 | `FORBIDDEN` | Not a member / not the owner |
| 404 | `NOT_FOUND` | Resource does not exist |
| 409 | `CONFLICT` | Duplicate (e.g., already a member, already voted) |

### Empty States
- List endpoints return `{ "data": [] }` when no items exist — never `null` or `undefined`.
- Settlement endpoint returns `{ "data": { "balances": [], "payments": [] } }` when no expenses exist.

---

## Endpoints

### 1. Profile

#### GET /api/profile
Get the current user's profile.

- **Auth:** Required
- **Response 200:**
```json
{
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "display_name": "Jane",
    "avatar_url": "https://...",
    "created_at": "2026-01-01T00:00:00Z",
    "updated_at": "2026-01-01T00:00:00Z"
  }
}
```

#### PATCH /api/profile
Update the current user's profile.

- **Auth:** Required
- **Request body:**
```json
{
  "display_name": "New Name"
}
```
- **Validation:** `display_name` must be 1-50 characters.
- **Updatable fields:** `display_name` only in MVP. No avatar upload.
- **Response 200:** Updated profile object (same shape as GET).

---

### 2. Trips

#### POST /api/trips
Create a new trip. The authenticated user becomes the owner.

- **Auth:** Required
- **Request body:**
```json
{
  "name": "Beach Weekend",
  "description": "Optional description"
}
```
- **Validation:**
  - `name`: required, 1-100 characters.
  - `description`: optional, max 500 characters.
- **Side effects:**
  - Creates a row in `trips` with `status = 'planning'`, `created_by = auth.uid()`.
  - Creates a row in `trip_members` with `role = 'owner'`.
- **Response 201:**
```json
{
  "data": {
    "id": "uuid",
    "name": "Beach Weekend",
    "description": "Optional description",
    "status": "planning",
    "created_by": "uuid",
    "selected_date_option_id": null,
    "selected_destination_option_id": null,
    "created_at": "...",
    "updated_at": "..."
  }
}
```

#### GET /api/trips
List all trips the current user is a member of.

- **Auth:** Required
- **Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Beach Weekend",
      "description": "...",
      "status": "planning",
      "created_by": "uuid",
      "member_count": 4,
      "created_at": "...",
      "updated_at": "..."
    }
  ]
}
```
- **Notes:** Joins through `trip_members` where `user_id = auth.uid()`. Includes a `member_count` for display. Ordered by `created_at DESC`.

#### GET /api/trips/:tripId
Get full trip details including members.

- **Auth:** Required. Must be a trip member.
- **Response 200:**
```json
{
  "data": {
    "id": "uuid",
    "name": "Beach Weekend",
    "description": "...",
    "status": "planning",
    "created_by": "uuid",
    "selected_date_option_id": null,
    "selected_destination_option_id": null,
    "members": [
      {
        "user_id": "uuid",
        "display_name": "Jane",
        "avatar_url": "https://...",
        "role": "owner",
        "joined_at": "..."
      }
    ],
    "created_at": "...",
    "updated_at": "..."
  }
}
```

#### PATCH /api/trips/:tripId
Update trip details. Owner only.

- **Auth:** Required. Must be trip owner.
- **Request body (all fields optional):**
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "status": "confirmed",
  "selected_date_option_id": "uuid-or-null",
  "selected_destination_option_id": "uuid-or-null"
}
```
- **Validation:**
  - `name`: 1-100 characters if provided.
  - `description`: max 500 characters if provided.
  - `status`: must be a valid `trip_status` value. Allowed transitions: `planning` → `confirmed` → `archived`. No backwards transitions.
  - `selected_date_option_id`: must reference a `trip_date_options` row belonging to this trip, or `null`.
  - `selected_destination_option_id`: must reference a `destination_options` row belonging to this trip, or `null`.
- **Response 200:** Updated trip object.

---

### 3. Invites

#### POST /api/trips/:tripId/invites
Generate an invite link for this trip.

- **Auth:** Required. Must be trip owner.
- **Request body:** None.
- **Side effects:** Creates a `trip_invites` row with a random `token` and `is_active = TRUE`.
- **Response 201:**
```json
{
  "data": {
    "id": "uuid",
    "trip_id": "uuid",
    "token": "abc123xyz",
    "is_active": true,
    "created_at": "..."
  }
}
```
- **Notes:** The frontend constructs the full invite URL: `{origin}/invite/{token}`.

#### GET /api/trips/:tripId/invites
List all invites for this trip.

- **Auth:** Required. Must be trip owner.
- **Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "token": "abc123xyz",
      "is_active": true,
      "created_at": "..."
    }
  ]
}
```

#### PATCH /api/trips/:tripId/invites/:inviteId
Deactivate (or reactivate) an invite.

- **Auth:** Required. Must be trip owner.
- **Request body:**
```json
{
  "is_active": false
}
```
- **Response 200:** Updated invite object.

#### GET /api/invites/:token/preview — PUBLIC
Preview trip info before joining. No authentication required.

- **Auth:** None (public endpoint).
- **Response 200:**
```json
{
  "data": {
    "trip_name": "Beach Weekend",
    "description": "Fun in the sun",
    "member_count": 4
  }
}
```
- **Response 404:** Token not found or invite deactivated.
- **Notes:** Returns minimal info. No member names, no sensitive data. Checks `is_active = TRUE`.

#### POST /api/invites/:token/join
Join a trip via invite token.

- **Auth:** Required.
- **Validation:**
  - Token must exist and `is_active = TRUE`.
  - User must not already be a member (return `409 CONFLICT` if duplicate).
- **Side effects:** Creates a `trip_members` row with `role = 'member'`.
- **Response 200:**
```json
{
  "data": {
    "trip_id": "uuid",
    "message": "Successfully joined trip"
  }
}
```

---

### 4. Date Options & Votes

#### POST /api/trips/:tripId/date-options
Add a date option to a trip.

- **Auth:** Required. Must be trip member.
- **Request body:**
```json
{
  "start_date": "2026-04-10",
  "end_date": "2026-04-13"
}
```
- **Validation:**
  - `start_date`: required, valid date string (YYYY-MM-DD).
  - `end_date`: required, valid date string, must be >= `start_date`.
- **Response 201:**
```json
{
  "data": {
    "id": "uuid",
    "trip_id": "uuid",
    "start_date": "2026-04-10",
    "end_date": "2026-04-13",
    "proposed_by": "uuid",
    "created_at": "..."
  }
}
```

#### GET /api/trips/:tripId/date-options
List all date options for a trip, with vote counts and the current user's vote status.

- **Auth:** Required. Must be trip member.
- **Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "start_date": "2026-04-10",
      "end_date": "2026-04-13",
      "proposed_by": {
        "user_id": "uuid",
        "display_name": "Jane"
      },
      "vote_count": 3,
      "voted_by_me": true,
      "is_selected": false,
      "created_at": "..."
    }
  ]
}
```
- **Notes:**
  - `vote_count`: count of `trip_date_votes` for this option.
  - `voted_by_me`: whether `auth.uid()` has a vote row for this option.
  - `is_selected`: whether `trips.selected_date_option_id` equals this option's id.

#### POST /api/trips/:tripId/date-options/:optionId/vote
Vote on a date option (toggle: creates vote if not exists, or returns conflict).

- **Auth:** Required. Must be trip member.
- **Request body:** None.
- **Response 201:** `{ "data": { "message": "Vote recorded" } }`
- **Response 409:** Already voted.

#### DELETE /api/trips/:tripId/date-options/:optionId/vote
Remove own vote from a date option (unvote).

- **Auth:** Required. Must be trip member. Can only delete own vote.
- **Response 200:** `{ "data": { "message": "Vote removed" } }`
- **Response 404:** No vote to remove.

---

### 5. Destination Options & Votes

#### POST /api/trips/:tripId/destination-options
Add a destination option.

- **Auth:** Required. Must be trip member.
- **Request body:**
```json
{
  "name": "Chiang Mai",
  "description": "Optional notes"
}
```
- **Validation:**
  - `name`: required, 1-100 characters.
  - `description`: optional, max 500 characters.
- **Response 201:** Created destination option object.

#### GET /api/trips/:tripId/destination-options
List all destination options with vote counts and current user's vote status.

- **Auth:** Required. Must be trip member.
- **Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Chiang Mai",
      "description": "...",
      "proposed_by": {
        "user_id": "uuid",
        "display_name": "Jane"
      },
      "vote_count": 2,
      "voted_by_me": false,
      "is_selected": true,
      "created_at": "..."
    }
  ]
}
```

#### POST /api/trips/:tripId/destination-options/:optionId/vote
Vote on a destination option.

- **Auth:** Required. Must be trip member.
- **Request body:** None.
- **Response 201:** `{ "data": { "message": "Vote recorded" } }`
- **Response 409:** Already voted.

#### DELETE /api/trips/:tripId/destination-options/:optionId/vote
Remove own vote (unvote).

- **Auth:** Required. Must be trip member.
- **Response 200:** `{ "data": { "message": "Vote removed" } }`
- **Response 404:** No vote to remove.

---

### 6. Expenses

#### POST /api/trips/:tripId/expenses
Add an expense.

- **Auth:** Required. Must be trip member.
- **Request body:**
```json
{
  "title": "Dinner",
  "amount": 150.00,
  "paid_by": "uuid",
  "participant_ids": ["uuid", "uuid", "uuid"]
}
```
- **Validation:**
  - `amount`: required, number, must be > 0, max 2 decimal places.
  - `paid_by`: required, must be a trip member's `user_id`.
  - `participant_ids`: required, array of UUIDs, at least 1 entry, all must be trip members.
  - `title`: optional, max 200 characters.
- **Side effects:**
  - Creates one `expenses` row.
  - Creates one `expense_participants` row per entry in `participant_ids`.
  - `created_by` is set to `auth.uid()`.
- **Response 201:**
```json
{
  "data": {
    "id": "uuid",
    "trip_id": "uuid",
    "title": "Dinner",
    "amount": 150.00,
    "paid_by": {
      "user_id": "uuid",
      "display_name": "Jane"
    },
    "participants": [
      { "user_id": "uuid", "display_name": "Jane" },
      { "user_id": "uuid", "display_name": "Tom" },
      { "user_id": "uuid", "display_name": "Alex" }
    ],
    "created_at": "..."
  }
}
```

#### GET /api/trips/:tripId/expenses
List all expenses for a trip.

- **Auth:** Required. Must be trip member.
- **Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "Dinner",
      "amount": 150.00,
      "paid_by": {
        "user_id": "uuid",
        "display_name": "Jane"
      },
      "participants": [
        { "user_id": "uuid", "display_name": "Jane" },
        { "user_id": "uuid", "display_name": "Tom" }
      ],
      "created_at": "..."
    }
  ]
}
```
- **Notes:** Ordered by `created_at DESC`.

---

### 7. Settlement

#### GET /api/trips/:tripId/settlement
Compute settlement summary for a trip. This is a **read-only computed endpoint** — no data is stored.

- **Auth:** Required. Must be trip member.
- **Computation logic:**
  1. Fetch all expenses and their participants for the trip.
  2. For each expense, each participant's share = `amount / participant_count`.
  3. Compute net balance per member: `total_paid - total_owed`.
  4. Generate directed payments list: members with negative balance pay members with positive balance.
  5. MVP uses a simple greedy approach (not optimized min-cash-flow).
- **Response 200:**
```json
{
  "data": {
    "balances": [
      {
        "user_id": "uuid",
        "display_name": "Jane",
        "total_paid": 300.00,
        "total_owed": 150.00,
        "net": 150.00
      },
      {
        "user_id": "uuid",
        "display_name": "Tom",
        "total_paid": 0,
        "total_owed": 150.00,
        "net": -150.00
      }
    ],
    "payments": [
      {
        "from": { "user_id": "uuid", "display_name": "Tom" },
        "to": { "user_id": "uuid", "display_name": "Jane" },
        "amount": 150.00
      }
    ]
  }
}
```
- **Empty state (no expenses):**
```json
{
  "data": {
    "balances": [],
    "payments": []
  }
}
```

---

## Route File Map

For Codex — the exact file paths to create:

```
src/app/
  api/
    profile/
      route.ts                              → GET, PATCH
    trips/
      route.ts                              → GET, POST
      [tripId]/
        route.ts                            → GET, PATCH
        invites/
          route.ts                          → GET, POST
          [inviteId]/
            route.ts                        → PATCH
        date-options/
          route.ts                          → GET, POST
          [optionId]/
            vote/
              route.ts                      → POST, DELETE
        destination-options/
          route.ts                          → GET, POST
          [optionId]/
            vote/
              route.ts                      → POST, DELETE
        expenses/
          route.ts                          → GET, POST
        settlement/
          route.ts                          → GET
    invites/
      [token]/
        preview/
          route.ts                          → GET (public)
        join/
          route.ts                          → POST
```

## Auth Callback Route

```
src/app/
  auth/
    callback/
      route.ts                              → GET (handles Supabase OAuth callback)
```

This route handles the redirect from Supabase Auth (Google OAuth). It exchanges the auth code for a session and redirects to the dashboard.
