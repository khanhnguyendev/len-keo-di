# Task Board

## Goal
This document provides a practical task board that can be copied into GitHub Projects, Notion, or any Kanban-style workflow.

## Suggested board columns
- Inbox
- Next Up
- In Progress
- Review
- Blocked
- Done

## Suggested task properties
- Title
- Phase
- Agent Owner
- Priority
- Status
- Dependencies
- Deliverable
- Notes

## Phase 0 — Foundation

### T0-1 Confirm MVP scope
- Agent Owner: Gemini + Claude
- Priority: High
- Status: Next Up
- Deliverable: Finalized MVP scope reflected in PRD and UX docs
- Notes: Confirm what is included and excluded before implementation begins

### T0-2 Confirm architecture baseline
- Agent Owner: Claude
- Priority: High
- Status: Next Up
- Deliverable: Stable architecture and system design docs
- Notes: Confirm Next.js, Vercel, Supabase, and Google login direction

### T0-3 Confirm agent workflow and handoff rules
- Agent Owner: Claude
- Priority: Medium
- Status: Next Up
- Deliverable: Reviewed AGENTS.md and handoff process
- Notes: Ensure Gemini, Claude, and Codex responsibilities are clear

## Phase 1 — Authentication

### T1-1 Design sign-in UX
- Agent Owner: Gemini
- Priority: High
- Status: Next Up
- Dependencies: T0-1
- Deliverable: Sign-in UX states and flow for email login and Google login

### T1-2 Design auth backend flow
- Agent Owner: Claude
- Priority: High
- Status: Next Up
- Dependencies: T0-2, T1-1
- Deliverable: Auth flow design, callback flow, profile sync logic, env requirements

### T1-3 Implement email login
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T1-2
- Deliverable: Working email login flow

### T1-4 Implement Google login
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T1-2
- Deliverable: Working Google login flow

### T1-5 Validate session handling
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T1-3, T1-4
- Deliverable: Stable local and deployed auth session behavior

## Phase 2 — Trip creation and join flow

### T2-1 Design trip dashboard empty and create states
- Agent Owner: Gemini
- Priority: High
- Status: Next Up
- Dependencies: T0-1
- Deliverable: UX for no trips, create trip, and first-trip guidance

### T2-2 Design trip membership model
- Agent Owner: Claude
- Priority: High
- Status: Next Up
- Dependencies: T0-2, T2-1
- Deliverable: Schema and API for trips, trip_members, and trip_invites

### T2-3 Implement trip creation
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T2-2
- Deliverable: Working trip creation backend module

### T2-4 Implement invite join flow
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T2-2, T2-3
- Deliverable: Invite validation and trip join backend flow

## Phase 3 — Date voting

### T3-1 Design date voting UX
- Agent Owner: Gemini
- Priority: High
- Status: Next Up
- Dependencies: T2-1
- Deliverable: Date voting screen flow and state definitions

### T3-2 Design date voting schema and API
- Agent Owner: Claude
- Priority: High
- Status: Next Up
- Dependencies: T3-1, T2-2
- Deliverable: Detailed schema and API support for date voting

### T3-3 Implement date option creation
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T3-2
- Deliverable: Backend support for creating date options

### T3-4 Implement date vote submission and summary
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T3-2, T3-3
- Deliverable: Backend support for voting and summary results

## Phase 4 — Destination voting

### T4-1 Design destination voting UX
- Agent Owner: Gemini
- Priority: High
- Status: Next Up
- Dependencies: T3-1
- Deliverable: Destination voting screen flow and state definitions

### T4-2 Design destination voting schema and API
- Agent Owner: Claude
- Priority: High
- Status: Next Up
- Dependencies: T4-1, T2-2
- Deliverable: Detailed schema and API support for destination voting

### T4-3 Implement destination option creation
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T4-2
- Deliverable: Backend support for creating destination options

### T4-4 Implement destination vote submission and summary
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T4-2, T4-3
- Deliverable: Backend support for voting and summary results

## Phase 5 — Expense splitting

### T5-1 Design expense entry and settlement UX
- Agent Owner: Gemini
- Priority: High
- Status: Next Up
- Dependencies: T2-1
- Deliverable: Expense entry flow and settlement summary UX

### T5-2 Design expense schema and settlement rules
- Agent Owner: Claude
- Priority: High
- Status: Next Up
- Dependencies: T5-1, T2-2
- Deliverable: Expense data model, validation rules, and settlement logic design

### T5-3 Implement expense creation
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T5-2
- Deliverable: Backend support for expense creation and participant mapping

### T5-4 Implement settlement summary
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T5-2, T5-3
- Deliverable: Settlement summary backend logic

## Phase 6 — Review and hardening

### T6-1 UX pass on MVP flows
- Agent Owner: Gemini
- Priority: Medium
- Status: Next Up
- Dependencies: T1-5, T2-4, T3-4, T4-4, T5-4
- Deliverable: List of UX issues and safe improvements

### T6-2 Consistency review across docs and implementation
- Agent Owner: Claude
- Priority: High
- Status: Next Up
- Dependencies: T1-5, T2-4, T3-4, T4-4, T5-4
- Deliverable: Mismatch report and prioritized fixes

### T6-3 Fix backend inconsistencies
- Agent Owner: Codex
- Priority: High
- Status: Next Up
- Dependencies: T6-2
- Deliverable: Updated backend implementation aligned with approved docs

## Suggested daily plan

### Day 1
- T0-1 Confirm MVP scope
- T0-2 Confirm architecture baseline
- T1-1 Design sign-in UX

### Day 2
- T1-2 Design auth backend flow
- T1-3 Implement email login

### Day 3
- T1-4 Implement Google login
- T1-5 Validate session handling

### Day 4
- T2-1 Design trip dashboard empty and create states
- T2-2 Design trip membership model

### Day 5
- T2-3 Implement trip creation
- T2-4 Implement invite join flow

### Day 6
- T3-1 Design date voting UX
- T3-2 Design date voting schema and API

### Day 7
- T3-3 Implement date option creation
- T3-4 Implement date vote submission and summary

### Day 8
- T4-1 Design destination voting UX
- T4-2 Design destination voting schema and API

### Day 9
- T4-3 Implement destination option creation
- T4-4 Implement destination vote submission and summary

### Day 10
- T5-1 Design expense entry and settlement UX
- T5-2 Design expense schema and settlement rules

### Day 11
- T5-3 Implement expense creation
- T5-4 Implement settlement summary

### Day 12
- T6-1 UX pass on MVP flows
- T6-2 Consistency review across docs and implementation
- T6-3 Fix backend inconsistencies

## GitHub Projects setup suggestion
- Use a Kanban board with the suggested columns above
- Create one issue or card per task ID
- Add labels by phase, agent owner, and priority
- Keep handoff notes linked in each card when work moves between agents

## Notion setup suggestion
- Create a board view using the suggested columns
- Add a table view with all task properties
- Add filtered views by agent owner: Gemini, Claude, Codex
- Add a timeline view if you want to track the 12-day execution plan
