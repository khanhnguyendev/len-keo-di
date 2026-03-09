# Codex Prompt — Phase 5: Expenses and Settlement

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
- /docs/03-ux/PHASE_5_*.md
- /docs/04-reviews/BACKEND_REVIEW_PHASE_4_*.md (if available)

Assume Phases 1 through 4 are already implemented and working.

Task:
Implement Phase 5 only.

Phase 5 scope:
1. Expense create endpoint
2. Expense list endpoint
3. Expense participants handling
4. Validation for amount, payer, and participant membership
5. Settlement endpoint
6. Settlement computation on read only
7. Minimal integration UI or server wiring needed to verify expenses and settlement

Required business rules:
- Settlement is compute-only, no settlement table
- Equal split among selected participants only
- No expense editing in MVP
- No expense deletion in MVP
- Only trip members can create or view expenses
- Empty state for no expenses must be explicit and safe

Constraints:
- Do not add mark-as-paid unless the docs now explicitly include it
- Do not add debt simplification beyond what the docs specify
- Do not add realtime
- Stop after Phase 5 is complete

Output format:
1. Assumptions
2. Files created or changed
3. API routes implemented
4. Settlement computation behavior
5. Manual test checklist
6. Remaining MVP gaps if any
