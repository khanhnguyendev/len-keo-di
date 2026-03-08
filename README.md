# Len Keo Di

Documentation-first repository for a group trip planning web app, designed to be built with AI agents using Vercel and Supabase.

## Recommended reading order
1. docs/index.md
2. docs/01-product/PRD.md
3. docs/01-product/UX_FLOW.md
4. docs/01-product/AI_DESIGN.md
5. docs/02-engineering/ARCHITECTURE.md
6. docs/02-engineering/SYSTEM_DESIGN.md
7. docs/02-engineering/DATABASE_SCHEMA.md
8. docs/02-engineering/API_SPEC.md
9. docs/03-ai/AGENTS.md
10. docs/03-ai/HANDOFF_TEMPLATE.md
11. docs/03-ai/PROMPT_GUIDE.md
12. docs/03-ai/prompts/

## Product direction
- Core use case: plan group trips with friends
- MVP: trip creation, invite flow, date voting, destination voting, expense splitting
- Authentication: email login and Google login via Supabase Auth

## Team AI setup
- Gemini: UI/UX agent
- Claude: backend design and review agent
- Codex: backend implementation agent

## Tech direction
- Frontend: Next.js on Vercel
- Backend and data: Supabase
- AI workflow: prompt-driven planning, design, review, and implementation
