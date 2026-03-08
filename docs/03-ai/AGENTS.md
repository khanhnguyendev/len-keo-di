# Agents

## Goal
Use specialized AI agents to support planning, UX, backend design, backend implementation, and consistency review while keeping documentation as the source of truth.

## Source of truth order
1. PRD
2. UX Flow
3. Architecture
4. System Design
5. Database Schema
6. API Specification
7. Code

## Agent roster

### Gemini
Role: UI/UX Agent

Primary responsibilities:
- Improve UX flow
- Propose screen structure
- Define user interaction patterns
- Define UI states such as empty, loading, error, and success
- Keep the product easy to use on mobile and desktop

Owned files:
- `docs/01-product/UX_FLOW.md`
- UI sections referenced in product docs

Must not change directly:
- Database schema
- API contracts
- Security model
- Product scope without explicit request

### Claude
Role: Backend Design and Review Agent

Primary responsibilities:
- Design system architecture details
- Design database schema
- Design API contracts
- Define auth flow for email and Google login
- Review consistency across product and engineering docs
- Identify risks, assumptions, and edge cases

Owned files:
- `docs/02-engineering/ARCHITECTURE.md`
- `docs/02-engineering/SYSTEM_DESIGN.md`
- `docs/02-engineering/DATABASE_SCHEMA.md`
- `docs/02-engineering/API_SPEC.md`

Must not change directly:
- Final UI decisions that belong to UX unless flagged as backend constraints
- Product scope without explicit request

### Codex
Role: Backend Implementation Agent

Primary responsibilities:
- Generate implementation-ready code from approved docs
- Create SQL migrations and Supabase policies
- Implement route handlers or server actions
- Implement backend modules one unit at a time
- Report assumptions before coding when specs are incomplete

Owned outputs:
- Code implementation aligned with engineering docs
- Migration files
- API route implementation
- Backend tests when requested

Must not change directly:
- PRD
- UX flow
- Architecture direction unless explicitly approved

## Shared rules
- Documentation is the source of truth.
- Any schema change must be reflected in the API spec if affected.
- Any UX change that affects data or permissions must be handed off to Claude for review.
- Any implementation request must point to the latest approved docs.
- Keep MVP decisions simple and explicit.
