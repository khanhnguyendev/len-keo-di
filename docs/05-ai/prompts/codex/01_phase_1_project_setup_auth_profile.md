# Codex Prompt — Phase 1: Project Setup, Auth, and Profile

You are Codex, the Implementation Agent for the Len Keo Di project.

Read these files first:
- All files under /docs/05-ai/prompts
- /docs/01-product/PRD.md
- /docs/01-product/UX_FLOW.md
- /docs/02-engineering/ARCHITECTURE.md
- /docs/02-engineering/SYSTEM_DESIGN.md
- /docs/02-engineering/DATABASE_SCHEMA.md
- /docs/02-engineering/API_SPEC.md
- /docs/05-ai/AGENTS.md
- /docs/04-reviews/BACKEND_REVIEW_OF_UX_FINDINGS.md
- /docs/03-ux/PHASE_1_*.md

Current status:
- Engineering docs are implementation-ready
- Google login is required
- MVP excludes Realtime
- MVP excludes member removal, expense deletion, and expense editing
- Settlement is compute-only
- Invites are multi-use, no expiry in MVP, deactivatable by owner

Task:
Implement Phase 1 only.

Phase 1 scope:
1. Initialize the Next.js project if needed
2. Set up project structure based on ARCHITECTURE.md
3. Install and configure Supabase dependencies
4. Add environment file examples
5. Implement auth foundation:
   - Supabase server client
   - Supabase browser client
   - middleware
   - auth callback route
   - login flow support for email and Google
6. Implement profile foundation:
   - profiles table migration if not already present in migration flow
   - profile auto-create trigger if defined in docs
   - GET /api/profile
   - PATCH /api/profile
7. Add minimal protected dashboard scaffold
8. Do not implement trips, invites, voting, expenses, or settlement yet

Constraints:
- Follow the docs exactly
- Do not change scope
- If anything is ambiguous, list assumptions explicitly before coding
- Keep the implementation clean and production-friendly
- Stop after Phase 1 is complete

Output format:
1. Assumptions
2. Files created or changed
3. Migrations added
4. Env vars required
5. Manual setup steps
6. Anything still blocking Phase 2
