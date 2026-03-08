# Database Schema

## Document Status
- Status: Implementation-ready
- Database: Supabase Postgres
- Auth: Supabase Auth (manages `auth.users` — not defined here)
- Decisions from: BACKEND_REVIEW_OF_UX_FINDINGS.md

## Conventions
- All primary keys are `id UUID DEFAULT gen_random_uuid()`.
- All tables include `created_at TIMESTAMPTZ DEFAULT now()`.
- Tables with mutable rows include `updated_at TIMESTAMPTZ DEFAULT now()` with a trigger.
- Foreign keys use `ON DELETE RESTRICT` unless stated otherwise.
- All `user_id` references point to `auth.users(id)`, not `profiles(id)` (they share the same UUID, but the FK target is `auth.users`).
- MVP does not support soft delete. No `deleted_at` columns.

## Custom Types

```sql
CREATE TYPE trip_status AS ENUM ('planning', 'confirmed', 'archived');
CREATE TYPE trip_member_role AS ENUM ('owner', 'member');
```

---

## Tables

### 1. profiles

Stores user identity for display purposes. Created automatically via database trigger when a new row appears in `auth.users`.

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `id` | UUID | NO | — | PK. Same value as `auth.users.id`. FK to `auth.users(id)`. |
| `email` | TEXT | NO | — | Copied from `auth.users.email`. |
| `display_name` | TEXT | NO | — | Google: full name. Email: portion before `@`. Editable by user. |
| `avatar_url` | TEXT | YES | NULL | Google: profile photo URL. Email: null. No custom upload in MVP. |
| `created_at` | TIMESTAMPTZ | NO | `now()` | |
| `updated_at` | TIMESTAMPTZ | NO | `now()` | Updated via trigger. |

**Trigger:** `on_auth_user_created` — after insert on `auth.users`, insert a row into `profiles` with:
- `id` = `NEW.id`
- `email` = `NEW.email`
- `display_name` = `COALESCE(NEW.raw_user_meta_data->>'full_name', SPLIT_PART(NEW.email, '@', 1))`
- `avatar_url` = `NEW.raw_user_meta_data->>'avatar_url'`

**Indexes:**
- PK on `id`

---

### 2. trips

Central planning workspace. One row per trip.

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | PK |
| `name` | TEXT | NO | — | Trip name. Max 100 chars (app-level validation). |
| `description` | TEXT | YES | NULL | Optional trip description. |
| `status` | `trip_status` | NO | `'planning'` | Lifecycle state. |
| `created_by` | UUID | NO | — | FK to `auth.users(id)`. The trip creator/owner. |
| `selected_date_option_id` | UUID | YES | NULL | FK to `trip_date_options(id)`. Set by owner to finalize date. |
| `selected_destination_option_id` | UUID | YES | NULL | FK to `destination_options(id)`. Set by owner to finalize destination. |
| `created_at` | TIMESTAMPTZ | NO | `now()` | |
| `updated_at` | TIMESTAMPTZ | NO | `now()` | Updated via trigger. |

**Constraints:**
- `selected_date_option_id` FK has `ON DELETE SET NULL`.
- `selected_destination_option_id` FK has `ON DELETE SET NULL`.

**Indexes:**
- PK on `id`
- Index on `created_by`

---

### 3. trip_members

Join table linking users to trips. A row is created when the owner creates a trip (role = owner) or when a user joins via invite (role = member).

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | PK |
| `trip_id` | UUID | NO | — | FK to `trips(id)` |
| `user_id` | UUID | NO | — | FK to `auth.users(id)` |
| `role` | `trip_member_role` | NO | `'member'` | `owner` for creator, `member` for joiners. |
| `joined_at` | TIMESTAMPTZ | NO | `now()` | |

**Constraints:**
- UNIQUE on `(trip_id, user_id)` — prevents duplicate membership.

**Indexes:**
- PK on `id`
- Unique index on `(trip_id, user_id)`
- Index on `user_id` (for "list my trips" query)

**MVP rule:** No row deletion. Members cannot be removed.

---

### 4. trip_invites

Invite tokens for joining a trip. Multi-use. No expiry in MVP.

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | PK |
| `trip_id` | UUID | NO | — | FK to `trips(id)` |
| `token` | TEXT | NO | — | Random unique token (nanoid or UUID). Used in invite URL. |
| `is_active` | BOOLEAN | NO | `TRUE` | Owner can deactivate. Deactivated invites reject joins. |
| `created_by` | UUID | NO | — | FK to `auth.users(id)`. Must be the trip owner. |
| `expires_at` | TIMESTAMPTZ | YES | NULL | Reserved for post-MVP. Not enforced in MVP logic. |
| `created_at` | TIMESTAMPTZ | NO | `now()` | |

**Constraints:**
- UNIQUE on `token`.

**Indexes:**
- PK on `id`
- Unique index on `token`
- Index on `trip_id`

**MVP rules:**
- Invites are multi-use (no use counter).
- `expires_at` is always NULL in MVP. Application logic ignores it.
- Validation: check `is_active = TRUE` only.

---

### 5. trip_date_options

A proposed date range that members can vote on.

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | PK |
| `trip_id` | UUID | NO | — | FK to `trips(id)` |
| `start_date` | DATE | NO | — | Start of proposed date range. |
| `end_date` | DATE | NO | — | End of proposed date range. Must be >= `start_date`. |
| `proposed_by` | UUID | NO | — | FK to `auth.users(id)`. Must be a trip member. |
| `created_at` | TIMESTAMPTZ | NO | `now()` | |

**Constraints:**
- CHECK: `end_date >= start_date`

**Indexes:**
- PK on `id`
- Index on `trip_id`

**MVP rule:** No deletion. Once created, a date option persists.

---

### 6. trip_date_votes

One vote per user per date option. Toggle semantics: to "unvote," delete the row.

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | PK |
| `date_option_id` | UUID | NO | — | FK to `trip_date_options(id)` |
| `user_id` | UUID | NO | — | FK to `auth.users(id)`. Must be a trip member. |
| `created_at` | TIMESTAMPTZ | NO | `now()` | |

**Constraints:**
- UNIQUE on `(date_option_id, user_id)` — one vote per user per option.

**Indexes:**
- PK on `id`
- Unique index on `(date_option_id, user_id)`
- Index on `date_option_id` (for vote count queries)

---

### 7. destination_options

A proposed destination that members can vote on.

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | PK |
| `trip_id` | UUID | NO | — | FK to `trips(id)` |
| `name` | TEXT | NO | — | Destination name. Max 100 chars (app-level). |
| `description` | TEXT | YES | NULL | Optional notes about the destination. |
| `proposed_by` | UUID | NO | — | FK to `auth.users(id)`. Must be a trip member. |
| `created_at` | TIMESTAMPTZ | NO | `now()` | |

**Indexes:**
- PK on `id`
- Index on `trip_id`

**MVP rule:** No deletion. Once created, a destination option persists.

---

### 8. destination_votes

One vote per user per destination option. Toggle semantics: to "unvote," delete the row.

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | PK |
| `destination_option_id` | UUID | NO | — | FK to `destination_options(id)` |
| `user_id` | UUID | NO | — | FK to `auth.users(id)`. Must be a trip member. |
| `created_at` | TIMESTAMPTZ | NO | `now()` | |

**Constraints:**
- UNIQUE on `(destination_option_id, user_id)` — one vote per user per option.

**Indexes:**
- PK on `id`
- Unique index on `(destination_option_id, user_id)`
- Index on `destination_option_id`

---

### 9. expenses

A shared expense paid by one member, split among selected participants.

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | PK |
| `trip_id` | UUID | NO | — | FK to `trips(id)` |
| `title` | TEXT | YES | NULL | Optional label (e.g., "Dinner at restaurant"). |
| `amount` | NUMERIC(10,2) | NO | — | Must be > 0. Stored in smallest practical unit (e.g., 150.00 = $150). |
| `paid_by` | UUID | NO | — | FK to `auth.users(id)`. The member who paid. Must be a trip member. |
| `created_by` | UUID | NO | — | FK to `auth.users(id)`. The member who recorded the expense. Usually same as `paid_by`. |
| `created_at` | TIMESTAMPTZ | NO | `now()` | |

**Constraints:**
- CHECK: `amount > 0`

**Indexes:**
- PK on `id`
- Index on `trip_id`
- Index on `paid_by`

**MVP rules:**
- No deletion. Once created, an expense persists.
- No editing. Expense records are append-only in MVP.
- Single currency assumed (no currency column in MVP).

---

### 10. expense_participants

Which members share a given expense. Used to compute equal splits.

| Column | Type | Nullable | Default | Notes |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | PK |
| `expense_id` | UUID | NO | — | FK to `expenses(id)` |
| `user_id` | UUID | NO | — | FK to `auth.users(id)`. Must be a trip member. |

**Constraints:**
- UNIQUE on `(expense_id, user_id)` — a user appears at most once per expense.

**Indexes:**
- PK on `id`
- Unique index on `(expense_id, user_id)`
- Index on `expense_id`

**Business rule:** An expense must have at least one participant. Enforced at application level (not DB constraint), since SQL cannot enforce "at least one child row" natively without triggers.

---

## RLS Policy Summary

All tables use Row Level Security. The core pattern: a user can access a row if they are a member of the associated trip.

| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `profiles` | Own row only (`id = auth.uid()`) | Via trigger only (not direct) | Own row only | Not allowed |
| `trips` | Member of trip | Authenticated (creates trip) | Owner only (`created_by = auth.uid()`) | Not allowed in MVP |
| `trip_members` | Member of same trip | Via invite join flow or trip creation | Not allowed in MVP | Not allowed in MVP |
| `trip_invites` | Owner of trip | Owner of trip | Owner of trip (deactivate) | Not allowed in MVP |
| `trip_date_options` | Member of trip | Member of trip | Not allowed in MVP | Not allowed in MVP |
| `trip_date_votes` | Member of trip | Member of trip (unique check) | Not allowed | Own vote only (for toggle/unvote) |
| `destination_options` | Member of trip | Member of trip | Not allowed in MVP | Not allowed in MVP |
| `destination_votes` | Member of trip | Member of trip (unique check) | Not allowed | Own vote only (for toggle/unvote) |
| `expenses` | Member of trip | Member of trip | Not allowed in MVP | Not allowed in MVP |
| `expense_participants` | Member of trip | Member of trip (during expense creation) | Not allowed | Not allowed in MVP |

**"Member of trip" check pattern** (used in most policies):
```sql
EXISTS (
  SELECT 1 FROM trip_members
  WHERE trip_members.trip_id = <table>.trip_id
  AND trip_members.user_id = auth.uid()
)
```

**Special case — `trip_invites` for public preview:**
An additional SELECT policy on `trip_invites` joined to `trips` allows reading `trip.name`, `trip.description`, and a member count when a valid `token` is provided, even without authentication. This is implemented via a database function or a public API route that bypasses RLS.

---

## Entity Relationship Summary

```
profiles  1──────M  trip_members
trips     1──────M  trip_members
trips     1──────M  trip_invites
trips     1──────M  trip_date_options
trips     1──────M  destination_options
trips     1──────M  expenses
trips     M──────1  trip_date_options      (selected_date_option_id, nullable)
trips     M──────1  destination_options     (selected_destination_option_id, nullable)
trip_date_options  1──────M  trip_date_votes
destination_options  1──────M  destination_votes
expenses  1──────M  expense_participants
```

## Migration Order

Migrations must be applied in this order due to FK dependencies:

1. Create custom types (`trip_status`, `trip_member_role`)
2. `profiles` (depends on `auth.users`)
3. `trips` (depends on `auth.users`; FKs to options tables added later via ALTER)
4. `trip_members` (depends on `trips`, `auth.users`)
5. `trip_invites` (depends on `trips`, `auth.users`)
6. `trip_date_options` (depends on `trips`, `auth.users`)
7. `trip_date_votes` (depends on `trip_date_options`, `auth.users`)
8. `destination_options` (depends on `trips`, `auth.users`)
9. `destination_votes` (depends on `destination_options`, `auth.users`)
10. `expenses` (depends on `trips`, `auth.users`)
11. `expense_participants` (depends on `expenses`, `auth.users`)
12. ALTER `trips` to add FKs for `selected_date_option_id` and `selected_destination_option_id`
13. Create `on_auth_user_created` trigger for `profiles`
14. Create `updated_at` triggers for `profiles`, `trips`
15. Enable RLS and create policies for all tables
