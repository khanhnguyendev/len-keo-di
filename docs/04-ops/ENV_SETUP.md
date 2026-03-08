# Environment Setup

## Goal
This document explains how to configure the local and hosted environment for the Len Keo Di project.

## Core environment variables

### Public variables
- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Server-only variables
- `SUPABASE_SERVICE_ROLE_KEY` (only if required for trusted server operations)

## Recommended local file
Create a local environment file:

```bash
.env.local
```

Example:

```bash
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## Environment rules
- Never commit real secrets into the repository.
- Use `NEXT_PUBLIC_` only for values intended for the browser.
- Keep service-role keys server-only.
- Keep local, preview, and production values separated.

## Vercel environment setup
Add environment variables in the Vercel project settings.

Recommended values by environment:
- Development: local or development project values
- Preview: preview-safe values
- Production: live project values

## Supabase auth-related settings
The following application URLs must stay aligned:
- Site URL
- Redirect URLs
- OAuth callback configuration

## Minimum setup checklist
- Create `.env.local`
- Add Supabase project URL and anon key
- Add site URL
- Add service role key only if server-side privileged operations are truly needed
- Verify local login works before deployment
