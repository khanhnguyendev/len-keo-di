# Architecture

## Document Status
- Status: Implementation-ready
- Decisions from: BACKEND_REVIEW_OF_UX_FINDINGS.md

## Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | Next.js 14+ (App Router) | UI rendering, client components, server components |
| Deployment | Vercel | Hosting, serverless functions, edge network |
| Auth | Supabase Auth | Email (magic link) and Google OAuth |
| Database | Supabase Postgres | Application data, RLS policies |
| ORM / Client | Supabase JS (`@supabase/supabase-js`, `@supabase/ssr`) | Database queries, auth session management |

## Architecture Pattern

The app uses **Next.js App Router** with:
- **Server Components** for pages that fetch data on the server.
- **Client Components** for interactive UI (forms, voting buttons, etc.).
- **Route Handlers** (`src/app/api/*/route.ts`) for all backend API logic.
- **No separate backend service.** All server logic lives in Next.js route handlers deployed as Vercel serverless functions.

**Data flow:**
```
Browser (Client Component)
  → fetch('/api/trips/...')
    → Route Handler (src/app/api/trips/[tripId]/route.ts)
      → Supabase Server Client (created from request cookies)
        → Supabase Postgres (with RLS enforced)
      ← Query result
    ← JSON response
  ← State update / re-render
```

**Alternative flow for server-rendered pages:**
```
Browser request
  → Server Component (src/app/trips/[tripId]/page.tsx)
    → Supabase Server Client (created from request cookies)
      → Supabase Postgres (with RLS enforced)
    ← Data passed as props to Client Components
  ← HTML + hydration
```

Both patterns are valid. Route Handlers are required for mutations (POST, PATCH, DELETE). Server Components can be used for initial page loads to reduce client-side fetching.

---

## Directory Structure

```
len-keo-di/
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout (providers, global styles)
│   │   ├── page.tsx                      # Landing page (public)
│   │   ├── auth/
│   │   │   ├── login/
│   │   │   │   └── page.tsx              # Sign-in page
│   │   │   └── callback/
│   │   │       └── route.ts              # OAuth callback handler
│   │   ├── dashboard/
│   │   │   └── page.tsx                  # Trip list (authenticated)
│   │   ├── trips/
│   │   │   └── [tripId]/
│   │   │       ├── page.tsx              # Trip workspace (dates, destinations, expenses)
│   │   │       └── ...                   # Sub-pages if needed
│   │   ├── invite/
│   │   │   └── [token]/
│   │   │       └── page.tsx              # Invite landing page (preview + join)
│   │   └── api/
│   │       ├── profile/
│   │       │   └── route.ts
│   │       ├── trips/
│   │       │   ├── route.ts
│   │       │   └── [tripId]/
│   │       │       ├── route.ts
│   │       │       ├── invites/
│   │       │       │   ├── route.ts
│   │       │       │   └── [inviteId]/
│   │       │       │       └── route.ts
│   │       │       ├── date-options/
│   │       │       │   ├── route.ts
│   │       │       │   └── [optionId]/
│   │       │       │       └── vote/
│   │       │       │           └── route.ts
│   │       │       ├── destination-options/
│   │       │       │   ├── route.ts
│   │       │       │   └── [optionId]/
│   │       │       │       └── vote/
│   │       │       │           └── route.ts
│   │       │       ├── expenses/
│   │       │       │   └── route.ts
│   │       │       └── settlement/
│   │       │           └── route.ts
│   │       └── invites/
│   │           └── [token]/
│   │               ├── preview/
│   │               │   └── route.ts      # Public endpoint
│   │               └── join/
│   │                   └── route.ts
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── server.ts                 # createServerClient from cookies
│   │   │   ├── admin.ts                  # createServiceRoleClient (for triggers/admin ops)
│   │   │   └── middleware.ts             # Session refresh in middleware
│   │   ├── auth.ts                       # getAuthUser helper
│   │   ├── membership.ts                 # checkMembership, checkOwnership helpers
│   │   ├── settlement.ts                 # Settlement computation (pure function)
│   │   └── validation.ts                 # Zod schemas or validation helpers
│   └── middleware.ts                     # Next.js middleware (session refresh + protected path redirects)
├── supabase/
│   └── migrations/
│       └── *.sql                     # Database migration files (ordered)
├── package.json
├── tsconfig.json
├── next.config.mjs
└── .env.local                        # NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY
```

---

## Authentication Architecture

### Session Management

Supabase Auth uses JWTs stored in HTTP-only cookies. The `@supabase/ssr` package handles cookie-based session management for Next.js.

**Middleware (`src/middleware.ts`):**
- Runs on every request.
- Refreshes the Supabase session token if needed (handles token expiry transparently).
- Redirects unauthenticated users on protected page paths (MVP: `/dashboard`, `/profile`) to `/auth/login?redirect=<path>`.
- API route handlers still enforce auth/authorization and return JSON `401/403` responses.

**Server-side auth check (`src/lib/auth.ts`):**
```typescript
// Pseudocode
async function getAuthUser(request: Request) {
  const supabase = createServerClient(cookies)
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return { user: null, error: 'UNAUTHORIZED' }
  return { user, error: null }
}
```

### Protected Routes Pattern

Every API route handler follows this pattern:

1. Call `getAuthUser()`. If null → 401.
2. For trip-scoped routes: call `checkMembership(tripId, userId)`. If false → 403.
3. For owner-only routes: call `checkOwnership(tripId, userId)`. If false → 403.
4. Proceed with business logic.

### OAuth Callback

The `/auth/callback` route:
1. Reads the `code` query parameter from the Supabase redirect.
2. Calls `supabase.auth.exchangeCodeForSession(code)`.
3. Redirects to `/dashboard`.

---

## Database Architecture

### Supabase Client Types

| Client | Created From | RLS | Use Case |
|---|---|---|---|
| **Server Client** | Request cookies (publishable key + user JWT) | Enforced | All API routes, server components |
| **Admin Client** | Secret key | Bypassed | Database triggers, admin scripts only |
| **Browser Client** | Publishable key (public) | Enforced | Client-side auth SDK calls (login/logout only) |

**Rule:** Never use the admin client in API routes. Always use the server client so that RLS is enforced as a defense-in-depth layer.

### Migration Strategy

- Migrations live in `supabase/migrations/`.
- Each migration is a numbered `.sql` file (e.g., `20260309000001_create_profiles.sql`).
- Apply migrations using the Supabase CLI: `supabase db push` (for remote) or `supabase db reset` (for local dev).
- Migration order is documented in DATABASE_SCHEMA.md.

---

## Environment Variables

| Variable | Public | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key |
| `SUPABASE_SECRET_KEY` | **No** | Admin key — server-side only, never exposed to client |

---

## Key Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| API style | Next.js Route Handlers (REST-like) | Native to App Router; no extra framework needed. |
| Auth | Supabase Auth with `@supabase/ssr` | Built-in cookie-based sessions; Google + email support out of the box. |
| Data access | Supabase JS client (not raw SQL, not Prisma) | Matches Supabase ecosystem; RLS works automatically. |
| Real-time | Not used in MVP | Fetch-on-action is sufficient for 3-10 users. Standard React patterns. |
| Settlement storage | Compute on read (no table) | Always consistent; no sync issues; simpler schema. |
| State management | Server-side rendering + client fetch | No global state library needed for MVP. Use React state + fetch. |
| Validation | Zod (recommended) | Type-safe validation; generates TypeScript types; lightweight. |

---

## Deployment

- **Platform:** Vercel.
- **Build:** `next build` via Vercel's automatic build pipeline.
- **Environment:** Set env vars in Vercel project settings.
- **Database:** Supabase hosted Postgres (separate from Vercel).
- **Domain:** Configure via Vercel dashboard.
- **No CI/CD pipeline in MVP.** Push to `main` triggers Vercel deploy.
