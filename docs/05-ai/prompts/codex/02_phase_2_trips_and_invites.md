# Codex Prompt — Phase 2: Trips and Invites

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
- /docs/03-ux/PHASE_2_*.md
- /docs/04-reviews/BACKEND_REVIEW_PHASE_1_*.md (if available)

Phase 1 is already implemented and working.

Task:
Implement Phase 2 only.

Phase 2 scope:
1. Trip creation
2. Trip list for current user
3. Trip detail endpoint for members only
4. Trip patch endpoint for owner only
5. Trip membership creation for owner on trip creation
6. Invite generation endpoint for owner
7. Invite preview endpoint
8. Invite join endpoint
9. Invite deactivate endpoint
10. Minimal trip list and trip detail UI scaffolds if needed for integration testing

Required business rules:
- Trip status enum: planning, confirmed, archived
- Owner manually finalizes trip decisions later
- Invites are multi-use
- Invites do not expire in MVP
- Invites can be deactivated by owner
- Non-members cannot access trip detail

Constraints:
- Do not implement voting yet
- Do not implement expenses yet
- Do not invent invite rules outside the docs
- Preserve RLS and membership-based access control
- Stop after Phase 2 is complete

Output format:
1. Assumptions
2. Files created or changed
3. Migrations added or updated
4. API routes implemented
5. Manual test checklist
6. Anything still blocking Phase 3
