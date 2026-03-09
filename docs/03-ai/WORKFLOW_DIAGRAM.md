# AI Workflow Diagram

## Purpose
This document defines the end-to-end workflow for running Gemini, Claude, and Codex across the Len Keo Di project.

## Agent Roles
- Gemini owns UI and UX design, flow clarity, states, and handoff-ready UX specs.
- Claude owns backend review, architecture alignment, schema and API consistency, security review, and implementation review.
- Codex owns implementation, scaffolding, migrations, API routes, UI coding, and incremental feature delivery.

## Core Rule
For each implementation phase, run UX and design handoff before coding. Do not let Codex guess UX if a Gemini phase prompt exists.

## Full Project Flow

```mermaid
flowchart TD
    A[Start Project] --> B[Prepare docs in /docs]
    B --> C[Gemini full-project analysis]
    C --> D[Save Gemini output to /docs/05-reviews]
    D --> E[Claude backend review of Gemini findings]
    E --> F[Save Claude review to /docs/05-reviews]
    F --> G[Claude expands engineering docs]
    G --> H[Engineering docs become implementation-ready]
    H --> I[Create phase prompts for Gemini and Codex]
    I --> J[Begin phase-by-phase execution]

Phase Execution Loop
flowchart TD
    A[Start current phase] --> B[Run Gemini phase prompt]
    B --> C[Save UX output to /docs/05-reviews]
    C --> D[Optional Claude UX-tech review]
    D --> E[Run Codex phase prompt]
    E --> F[Codex implements phase]
    F --> G[Run app locally and test manually]
    G --> H[Run Claude implementation review]
    H --> I{Approved?}
    I -- No --> J[Fix issues with Codex]
    J --> G
    I -- Yes --> K[Move to next phase]

Phase Order
flowchart LR
    A[Phase 1 Setup Auth Profile] --> B[Phase 2 Trips and Invites]
    B --> C[Phase 3 Date Voting]
    C --> D[Phase 4 Destination Voting]
    D --> E[Phase 5 Expenses and Settlement]

Initial Documentation Flow
flowchart TD
    A[PRD and UX docs exist] --> B[Gemini full-project UX analysis]
    B --> C[Claude backend review]
    C --> D[Claude expands ARCHITECTURE, SYSTEM_DESIGN, DATABASE_SCHEMA, API_SPEC]
    D --> E[Project becomes implementation-ready]


