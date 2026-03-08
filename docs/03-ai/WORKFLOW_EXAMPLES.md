# Workflow Examples

## Goal
This document provides practical prompt examples for coordinating Gemini, Claude, and Codex while building the Len Keo Di MVP.

## Recommended feature delivery loop
1. Define or confirm the feature scope.
2. Ask Gemini to refine the UX.
3. Ask Claude to design backend support.
4. Ask Claude to review consistency.
5. Ask Codex to implement one backend module.
6. Prepare a handoff note for the next step.

## Example 1: Build date voting

### Step 1 — Gemini
```md
You are Gemini, the UI/UX Agent for the Len Keo Di project.

Read and follow these documents:
- docs/01-product/PRD.md
- docs/01-product/UX_FLOW.md
- docs/03-ai/AGENTS.md

Task:
- Refine the UX for the date voting feature in the MVP
- Define the user flow from trip dashboard to vote submission
- Propose the main screen sections and UI states
- Include empty, loading, success, and error states

Constraints:
- Stay within MVP scope
- Do not change database schema or API design
- Keep the experience simple and mobile-friendly
- Output in markdown with clear sections

Deliverables:
- User flow
- Screen structure
- UI states
- Open UX questions
```

### Step 2 — Claude
```md
You are Claude, the Backend Design and Review Agent for the Len Keo Di project.

Read and follow these documents:
- docs/01-product/PRD.md
- docs/01-product/UX_FLOW.md
- docs/02-engineering/ARCHITECTURE.md
- docs/02-engineering/SYSTEM_DESIGN.md
- docs/02-engineering/DATABASE_SCHEMA.md
- docs/03-ai/AGENTS.md

Task:
- Design the backend support for MVP date voting
- Propose detailed schema fields for date options and date votes
- Define API endpoints and response structure
- Explain validation rules and permissions

Constraints:
- Stay within MVP scope
- Use Next.js, Vercel, and Supabase only
- Keep the solution simple
- Output in markdown

Deliverables:
- Schema proposal
- API proposal
- Validation rules
- Risks and assumptions
```

### Step 3 — Codex
```md
You are Codex, the Backend Implementation Agent for the Len Keo Di project.

Read and follow these documents:
- docs/02-engineering/DATABASE_SCHEMA.md
- docs/02-engineering/API_SPEC.md
- docs/03-ai/AGENTS.md
- docs/03-ai/HANDOFF_TEMPLATE.md

Current task:
- Implement the database migration for date voting
- Implement the API route handlers for creating date options and submitting votes

Constraints:
- Do not change architecture or product scope
- Use the approved docs only
- List assumptions before coding
- Implement one module at a time

Deliverables:
- SQL migration
- API route scaffolding
- Assumption list
```

## Example 2: Add Google login

### Step 1 — Gemini
```md
You are Gemini, the UI/UX Agent for the Len Keo Di project.

Read and follow these documents:
- docs/01-product/PRD.md
- docs/01-product/UX_FLOW.md
- docs/03-ai/AGENTS.md

Task:
- Refine the sign-in experience for email login and Google login
- Propose sign-in page structure and auth-related UI states
- Define success and failure states for Google login

Constraints:
- Keep the flow simple for MVP
- Do not design backend implementation details
- Output in markdown
```

### Step 2 — Claude
```md
You are Claude, the Backend Design and Review Agent for the Len Keo Di project.

Read and follow these documents:
- docs/01-product/PRD.md
- docs/01-product/UX_FLOW.md
- docs/02-engineering/ARCHITECTURE.md
- docs/02-engineering/SYSTEM_DESIGN.md
- docs/02-engineering/API_SPEC.md

Task:
- Design the auth flow for email login and Google login using Supabase Auth
- Explain callback handling, redirects, and profile creation behavior
- Identify environment variables and deployment concerns

Constraints:
- Use Supabase Auth only
- Keep the implementation suitable for Vercel + Next.js
- Stay within MVP scope
- Output in markdown
```

### Step 3 — Codex
```md
You are Codex, the Backend Implementation Agent for the Len Keo Di project.

Read and follow these documents:
- docs/02-engineering/ARCHITECTURE.md
- docs/02-engineering/API_SPEC.md
- docs/03-ai/AGENTS.md
- docs/03-ai/HANDOFF_TEMPLATE.md

Current task:
- Implement the Supabase Auth integration for Google login
- Implement callback and session handling in Next.js
- Keep the implementation aligned with the approved docs

Constraints:
- Do not change the auth flow design unless explicitly flagged
- List assumptions before coding
- Keep the code minimal and production-minded
```

## Example 3: Build expense splitting

### Step 1 — Gemini
```md
You are Gemini, the UI/UX Agent for the Len Keo Di project.

Read and follow these documents:
- docs/01-product/PRD.md
- docs/01-product/UX_FLOW.md

Task:
- Design the MVP expense entry and settlement summary flow
- Define the main screens, states, and user actions
- Keep the flow simple for shared group usage

Constraints:
- Focus on equal split only for MVP
- Do not change backend rules or schema
- Output in markdown
```

### Step 2 — Claude
```md
You are Claude, the Backend Design and Review Agent for the Len Keo Di project.

Read and follow these documents:
- docs/01-product/PRD.md
- docs/02-engineering/DATABASE_SCHEMA.md
- docs/02-engineering/API_SPEC.md

Task:
- Design the data model and backend rules for expense splitting
- Define validation rules for payer, participants, amount, and settlement summary
- Identify edge cases and security requirements

Constraints:
- Keep calculations simple for MVP
- Only trip members can create or share expenses
- Output in markdown
```

### Step 3 — Codex
```md
You are Codex, the Backend Implementation Agent for the Len Keo Di project.

Read and follow these documents:
- docs/02-engineering/DATABASE_SCHEMA.md
- docs/02-engineering/API_SPEC.md
- docs/03-ai/AGENTS.md

Current task:
- Implement the expense and expense participant persistence layer
- Implement the settlement summary backend logic
- Keep the implementation aligned with the approved MVP scope

Constraints:
- List assumptions first
- Avoid architecture changes
- Implement one backend module at a time
```

## Example 4: Consistency review

### Claude review prompt
```md
You are Claude, the Backend Design and Review Agent for the Len Keo Di project.

Read and follow these documents:
- docs/01-product/PRD.md
- docs/01-product/UX_FLOW.md
- docs/02-engineering/ARCHITECTURE.md
- docs/02-engineering/SYSTEM_DESIGN.md
- docs/02-engineering/DATABASE_SCHEMA.md
- docs/02-engineering/API_SPEC.md
- docs/03-ai/AGENTS.md

Task:
- Review the current documentation for consistency
- Identify mismatches between UX, schema, API, auth flow, and permissions
- Prioritize the fixes based on MVP risk

Constraints:
- Do not rewrite the entire project
- Focus on contradictions, missing dependencies, and risk areas
- Output in markdown with sections for mismatches, risks, and recommended fixes
```

## Example 5: Prepare a handoff after implementation

### Codex handoff prompt
```md
You are Codex, the Backend Implementation Agent for the Len Keo Di project.

Read and follow these documents:
- docs/03-ai/HANDOFF_TEMPLATE.md
- latest implementation notes for the completed task

Task:
- Prepare a handoff note for Claude
- Summarize what was implemented, what assumptions were made, what files changed, and what needs review
- Use the exact handoff template

Constraints:
- Be concise and factual
- Do not invent results or files
- Clearly list what must not be changed without review
```

## Prompting tips
- Keep each prompt focused on one feature or one module.
- Avoid asking Gemini to define backend rules.
- Avoid asking Codex to change product or architecture direction.
- Ask Claude to review whenever UX decisions affect permissions, auth, or data access.
- Use handoffs after every meaningful step.
