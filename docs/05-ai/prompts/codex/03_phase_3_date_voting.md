# Codex Prompt — Phase 3: Date Voting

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
- /docs/03-ux/PHASE_3_*.md
- /docs/04-reviews/BACKEND_REVIEW_PHASE_2_*.md (if available)

Assume Phases 1 and 2 are already implemented and working.

Task:
Implement Phase 3 only.

Phase 3 scope:
1. Create date option endpoint
2. List date options for a trip
3. Vote on date option
4. Unvote on date option
5. Date vote summary endpoint
6. Owner-driven trip finalization support for selected_date_option_id if defined in docs
7. Minimal integration UI or server wiring needed to verify the feature

Required business rules:
- Only trip members can view or interact with date voting
- Voting is not auto-finalized
- Owner explicitly chooses the final selected option
- Duplicate votes must be prevented
- Empty states must return clean API shapes

Constraints:
- Do not implement destination voting yet
- Do not implement expenses yet
- Do not add realtime
- Stop after Phase 3 is complete

Output format:
1. Assumptions
2. Files created or changed
3. API routes implemented
4. Validation and permission rules enforced
5. Manual test checklist
6. Anything still blocking Phase 4
