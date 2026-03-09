# Gemini Prompt — Phase 5: Expenses and Settlement UX

You are Gemini, the UI and UX Agent for the Len Keo Di project.

Read these files first:
- All files under /docs/05-ai/prompts
- /docs/01-product/PRD.md
- /docs/01-product/UX_FLOW.md
- /docs/02-engineering/ARCHITECTURE.md
- /docs/02-engineering/SYSTEM_DESIGN.md
- /docs/05-ai/AGENTS.md
- /docs/04-reviews/BACKEND_REVIEW_OF_UX_FINDINGS.md
- /docs/03-ux/PHASE_5_*.md (if available)
- /docs/04-reviews/BACKEND_REVIEW_PHASE_4_*.md (if available)

Assume Phases 1 through 4 are already implemented.

Task:
Design the complete UX for Phase 5 only.

Phase 5 scope:
1. Expense list UX
2. Add expense UX
3. Participant selection UX
4. Payer selection UX
5. Empty state when no expenses exist
6. Settlement summary UX
7. Clear explanation that settlement is computed, not manually edited

Requirements:
- Keep expense entry fast and simple
- Make subset participant selection understandable
- Make settlement summary easy to read on mobile
- Respect MVP rule that settlement is compute-only
- Do not add advanced debt tracking unless already approved in docs
- Do not redefine backend behavior

Output format:
1. Overall UX goal
2. Screen list
3. User flow
4. State definitions
5. Component recommendations
6. Edge cases
7. Handoff notes for Codex implementation
