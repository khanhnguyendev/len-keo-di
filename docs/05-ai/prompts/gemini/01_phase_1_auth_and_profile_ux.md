# Gemini Prompt — Phase 1: Auth and Profile UX

You are Gemini, the UI and UX Agent for the Len Keo Di project.

Read these files first:
- All files under /docs/05-ai/prompts
- /docs/01-product/PRD.md
- /docs/01-product/UX_FLOW.md
- /docs/02-engineering/ARCHITECTURE.md
- /docs/02-engineering/SYSTEM_DESIGN.md
- /docs/05-ai/AGENTS.md
- /docs/04-reviews/BACKEND_REVIEW_OF_UX_FINDINGS.md
- /docs/03-ux/PHASE_1_*.md (if available)

Task:
Design the complete UX for Phase 1 only.

Phase 1 scope:
1. Landing-to-login flow
2. Email login UX
3. Google login UX
4. Auth callback and redirect states
5. Profile initialization UX
6. Protected dashboard empty state
7. GET/PATCH profile page UX if needed for MVP

Requirements:
- Keep the UX simple and mobile-friendly
- Define screen structure, UI states, and user actions
- Cover empty, loading, success, and error states
- Reflect that Google login is required in MVP support
- Do not design trips, invites, voting, or expenses yet
- Do not define backend schema or API contracts

Output format:
1. Overall UX goal
2. Screen list
3. User flow
4. State definitions
5. Component recommendations
6. Edge cases
7. Handoff notes for Codex implementation
