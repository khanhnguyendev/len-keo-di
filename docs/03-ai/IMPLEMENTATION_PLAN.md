# Implementation Plan

## Goal
This document breaks the MVP into practical execution steps for Gemini, Claude, and Codex.

## MVP scope
- Authentication with email and Google login
- Trip creation
- Invite link join flow
- Date voting
- Destination voting
- Expense entry
- Settlement summary

## Delivery principles
- Move in small validated increments
- Freeze product and UX decisions before implementation where possible
- Use Claude as the backend design checkpoint
- Use Codex only after docs for the relevant module are stable
- Use handoff notes after each meaningful milestone

## Phase 0 — Project foundation

### Objectives
- Confirm product scope
- Confirm UX scope
- Confirm engineering direction
- Confirm AI workflow

### Gemini tasks
- Review PRD and UX flow
- Identify missing UX states for MVP
- Suggest any simplifications to reduce friction

### Claude tasks
- Review architecture, system design, and current data model
- Identify missing backend decisions
- Confirm auth direction with Supabase and Google login

### Codex tasks
- No implementation yet
- Prepare implementation assumptions list if needed

### Deliverables
- Stable MVP scope
- Stable UX flow
- Stable architecture baseline

## Phase 1 — Authentication

### Objectives
- Support email login
- Support Google login
- Ensure sessions work correctly in Next.js
- Create or sync profile data

### Gemini tasks
- Refine sign-in page UX
- Define sign-in states, error states, and post-login redirection UX

### Claude tasks
- Design auth flow with Supabase Auth
- Define callback handling and profile sync behavior
- Review security and environment requirements

### Codex tasks
- Implement auth integration
- Implement callback handling
- Implement profile bootstrap logic if required by the approved docs

### Exit criteria
- Users can log in with email
- Users can log in with Google
- Authenticated session works in local and deployed environments

## Phase 2 — Trip creation and join flow

### Objectives
- Allow authenticated users to create trips
- Allow invite-based trip joining
- Establish trip ownership and membership model

### Gemini tasks
- Refine trip creation screen and join flow UX
- Define dashboard empty state for users with no trips

### Claude tasks
- Finalize trips, trip_members, and trip_invites design
- Define permissions for trip owner and members
- Define API support for create and join actions

### Codex tasks
- Implement trip persistence
- Implement invite link validation and join flow
- Implement protected trip access

### Exit criteria
- A signed-in user can create a trip
- Another signed-in user can join through an invite link
- Membership and ownership rules are enforced

## Phase 3 — Date voting

### Objectives
- Allow trip members to create date options
- Allow trip members to vote on dates
- Show a simple summary view

### Gemini tasks
- Refine date voting screen UX
- Define vote action states and summary presentation

### Claude tasks
- Finalize date option and date vote schema
- Define validation, permissions, and summary API design

### Codex tasks
- Implement date voting schema and backend endpoints
- Implement summary query support

### Exit criteria
- Date options can be created
- Members can vote successfully
- Vote summary is visible and correct

## Phase 4 — Destination voting

### Objectives
- Allow trip members to add destination options
- Allow trip members to vote on destinations
- Show a simple summary view

### Gemini tasks
- Refine destination voting UX
- Ensure consistency with date voting patterns

### Claude tasks
- Finalize destination option and destination vote backend design
- Define validation and API behavior

### Codex tasks
- Implement destination voting schema and backend endpoints
- Implement summary query support

### Exit criteria
- Destination options can be created
- Members can vote successfully
- Destination summary is visible and correct

## Phase 5 — Expense splitting

### Objectives
- Allow trip members to add expenses
- Support equal split for MVP
- Show a settlement summary

### Gemini tasks
- Refine expense entry flow and settlement summary UX
- Define key states for empty, success, and validation errors

### Claude tasks
- Finalize expenses and expense_participants backend design
- Define settlement summary rules and edge cases

### Codex tasks
- Implement expense persistence
- Implement equal split logic
- Implement settlement summary backend logic

### Exit criteria
- Trip members can create expenses
- Expenses can be shared among selected members
- Settlement summary is generated correctly

## Phase 6 — Review and hardening

### Objectives
- Reduce MVP risk
- Improve consistency
- Catch missing edge cases before release

### Gemini tasks
- Review key UX paths for confusing states
- Suggest small usability improvements without changing scope

### Claude tasks
- Run consistency review across docs and implementation assumptions
- Review RLS, auth flow, and backend permissions

### Codex tasks
- Fix implementation issues found in review
- Clean up backend code and align names with docs

### Exit criteria
- No major mismatches between docs and implementation
- Core flows work end-to-end
- MVP is ready for internal testing

## Recommended weekly execution example

### Week 1
- Freeze MVP scope
- Finalize auth UX and backend design
- Implement email and Google login

### Week 2
- Finalize trip creation and join flow
- Implement trips, membership, and invites

### Week 3
- Finalize and implement date voting
- Review end-to-end flow

### Week 4
- Finalize and implement destination voting
- Review consistency with date voting

### Week 5
- Finalize and implement expense splitting
- Implement settlement summary

### Week 6
- Review, fix, and harden MVP
- Prepare internal launch

## Handoff rule per phase
At the end of each phase:
1. The current agent updates the relevant docs if needed.
2. The current agent prepares a handoff note using `docs/03-ai/HANDOFF_TEMPLATE.md`.
3. The next agent starts only after reading both the docs and the handoff note.

## Priority order if time is limited
1. Authentication
2. Trip creation and join flow
3. Date voting
4. Destination voting
5. Expense splitting
6. Review and hardening
