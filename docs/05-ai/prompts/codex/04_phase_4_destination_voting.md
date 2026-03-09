# Codex Prompt — Phase 4: Destination Voting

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
- /docs/03-ux/PHASE_4_*.md
- /docs/04-reviews/BACKEND_REVIEW_PHASE_3_*.md (if available)

Assume Phases 1, 2, and 3 are already implemented and working.

Task:
Implement Phase 4 only.

Phase 4 scope:
1. Create destination option endpoint
2. List destination options for a trip
3. Vote on destination option
4. Unvote on destination option
5. Destination vote summary endpoint
6. Owner-driven trip finalization support for selected_destination_option_id if defined in docs
7. Minimal integration UI or server wiring needed to verify the feature

Required business rules:
- Only trip members can view or interact with destination voting
- Voting is not auto-finalized
- Owner explicitly chooses the final selected option
- Duplicate votes must be prevented
- Empty states must return clean API shapes

Constraints:
- Mirror the date voting architecture where appropriate
- Do not implement expenses yet
- Do not add realtime
- Stop after Phase 4 is complete

Output format:
1. Assumptions
2. Files created or changed
3. API routes implemented
4. Validation and permission rules enforced
5. Manual test checklist
6. Anything still blocking Phase 5
