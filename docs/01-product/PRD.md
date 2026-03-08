# Product Requirements Document

## Document Status
- Product: Len Keo Di
- Type: MVP PRD
- Primary Platform: Web
- Target Stack: Next.js on Vercel with Supabase
- Authentication: Email login and Google login
- Status: Draft for implementation
- Source of truth level: Product

## Product Summary
Len Keo Di is a collaborative web application for planning group trips with friends. It helps a group decide when to go, where to go, who is joining, and how to split shared expenses in one shared workspace. The MVP focuses on fast coordination, lightweight decision-making, and simple expense tracking.

## Problem Statement
Planning a group trip in chat apps is messy and inefficient. Important information is scattered across messages, links, screenshots, and notes. It is hard to agree on dates, compare destination ideas, keep everyone aligned, and remember who paid for what. As a result, planning takes too long, decisions are unclear, and shared expenses often create confusion.

## Product Goal
The goal of Len Keo Di is to make group trip planning simple, visible, and collaborative. The product should help a group move from idea to decision with minimal friction. For the MVP, the main goal is not travel discovery or booking. The main goal is coordination.

## Target Users
- Groups of friends with 3 to 10 members
- Users planning short self-organized trips
- Users who prefer simple tools over heavy travel platforms
- Users who need a shared place to coordinate decisions and expenses

## Primary Use Cases
- A user creates a trip and invites friends to join
- The group votes on possible travel dates
- The group votes on destination options
- Group members add shared expenses
- The app calculates a simple settlement summary

## User Roles
### Guest
A guest is a non-authenticated visitor who can view public landing content but cannot create or join a trip.

### Authenticated User
An authenticated user can sign in, create trips, join trips through invite links, vote, and add expenses if they are a member of the trip.

### Trip Owner
A trip owner is the creator of the trip. The owner can create the trip, manage core trip details, and may have additional permissions such as managing invite links or closing decision phases if this is added later.

### Trip Member
A trip member is an authenticated user who has joined a trip. A member can vote on options and add expenses if they have access to that trip.

## MVP Scope
The MVP includes:
- Email login
- Google login
- Trip creation
- Invite-based trip joining
- Trip membership
- Date voting
- Destination voting
- Expense entry
- Equal split expense calculation
- Settlement summary

## Out of Scope for MVP
The MVP does not include:
- Travel booking
- Hotel booking
- Flight booking
- Full chat or messaging
- Realtime collaborative editing as a hard requirement
- AI-generated itineraries in the main user flow
- Multi-currency support
- Advanced debt optimization beyond simple settlement output
- Native mobile app
- Public trip discovery
- Social feed or profile system

## Product Principles
- Keep the product simple and fast
- Make group decisions visible
- Reduce coordination overhead
- Avoid unnecessary setup
- Support mobile-friendly usage
- Prefer clarity over feature depth in MVP

## Core Features

### 1. Authentication
The app must allow users to authenticate using email and Google login. Authentication is required before a user can create a trip, join a trip, vote, or add expenses.

#### Functional Requirements
- A user can sign in with email
- A user can sign in with Google
- A signed-in user can sign out
- A user session persists correctly after login
- A first-time authenticated user can be mapped to a profile record

#### Acceptance Criteria
- When a user signs in successfully, they are redirected to an authenticated area
- When login fails, the user sees a clear error state
- When a user refreshes the app after login, the session remains valid if not expired
- When a new user signs in for the first time, the app can create or initialize profile data

### 2. Trip Creation
An authenticated user can create a trip that becomes the main workspace for planning.

#### Functional Requirements
- A user can create a trip with a name
- A trip can optionally include a description
- A trip can optionally include draft travel date range metadata
- The creator becomes the trip owner
- A created trip appears in the creator’s trip list or dashboard

#### Acceptance Criteria
- When a valid trip form is submitted, a new trip is created
- When trip creation succeeds, the user can access the trip dashboard
- When required fields are missing, the user sees validation feedback
- The creator is stored as an owner or equivalent privileged member

### 3. Invite and Join Flow
A trip owner or permitted member can share a trip invite link so others can join the trip.

#### Functional Requirements
- A trip can have an invite link or invite token
- An authenticated user can join a trip through a valid invite
- The system must prevent duplicate membership
- The system must reject invalid or expired invite links if expiration is supported
- Only authenticated users can complete joining

#### Acceptance Criteria
- When a valid invite is opened by an authenticated user, the user can join the trip
- When a user is already a member, the system does not create duplicate membership
- When an invite is invalid, the user sees a clear error state
- When a guest opens an invite, the app asks the user to sign in first

### 4. Date Voting
Trip members can create date options and vote on them to identify the most suitable travel dates.

#### Functional Requirements
- A member can add one or more date options to a trip
- A member can vote on date options
- The app can summarize votes per option
- A user can only vote once per option
- The system must restrict voting to trip members

#### Acceptance Criteria
- When a member adds a valid date option, the option appears in the date voting list
- When a member votes on an option, the vote is saved and reflected in the summary
- When a non-member attempts to vote, the action is rejected
- When a member tries to submit a duplicate vote for the same rule set, the system handles it predictably
- The trip dashboard or voting screen shows a current vote summary

### 5. Destination Voting
Trip members can propose destination options and vote on them.

#### Functional Requirements
- A member can add destination options
- A member can vote on destination options
- The app can summarize votes per destination option
- A user can only vote once per option
- The system must restrict voting to trip members

#### Acceptance Criteria
- When a member adds a destination option, it appears in the destination list
- When a member votes, the vote summary updates accordingly
- When a non-member attempts to vote, the action is rejected
- The UI clearly distinguishes destination voting from date voting

### 6. Expense Entry
Trip members can record expenses related to the trip.

#### Functional Requirements
- A member can create an expense entry
- An expense includes an amount
- An expense includes a payer
- An expense can be shared with all members or a selected subset of members
- An expense can include an optional note or title
- Only trip members can create expenses

#### Acceptance Criteria
- When a valid expense is submitted, it is stored and shown in the expense list
- When a non-member tries to add an expense, the action is rejected
- When participants are selected, only those participants are included in the split
- The amount is validated before saving

### 7. Settlement Summary
The app calculates a simple settlement summary based on recorded expenses.

#### Functional Requirements
- The app calculates how much each included participant owes for each expense
- The app aggregates balances per member
- The app displays a simple summary of who owes and who paid more
- For MVP, equal split is sufficient
- Settlement is scoped to a single trip

#### Acceptance Criteria
- The settlement summary reflects all saved expenses for the trip
- Members who are not part of an expense are excluded from that split
- The summary is understandable to a normal user without requiring manual calculation
- If there are no expenses, the app shows a clear empty state

## User Stories
- As a guest, I want to sign in with Google so that I can access the app quickly
- As a guest, I want to sign in with email so that I can use the app without relying on a social provider
- As a user, I want my session to persist so that I do not need to log in repeatedly
- As a user, I want to create a trip so that I can start organizing a group plan
- As a trip owner, I want to invite friends with a link so that they can join easily
- As a user, I want to join a trip from a shared invite so that I can participate in planning
- As a trip member, I want to add possible travel dates so that the group can compare options
- As a trip member, I want to vote on travel dates so that the best date can emerge clearly
- As a trip member, I want to see vote totals so that I understand the current group preference
- As a trip member, I want to suggest destinations so that the group can consider multiple options
- As a trip member, I want to vote on destinations so that the group can make a decision faster
- As a trip member, I want to add an expense so that shared spending is recorded
- As a trip member, I want to choose who shares an expense so that costs are split fairly
- As a trip member, I want to see a settlement summary so that I know how much I owe or should receive

## Main User Flows
- Sign in and create first trip
- Join through invite
- Vote on dates
- Vote on destinations
- Add an expense and view settlement

## Business Rules
- Only authenticated users can create or join trips
- Only trip members can view trip details
- Only trip members can vote
- Only trip members can add expenses
- A user cannot be added as the same trip member multiple times
- A vote must belong to a valid trip option
- An expense must have a positive amount
- An expense must have at least one participant
- Settlement calculations are scoped to a single trip
- For MVP, expense splitting is equal among selected participants
- Profile creation or synchronization must happen after first successful authentication

## Edge Cases
- A user opens an invite link before signing in
- A user opens an invalid invite link
- A user attempts to join a trip twice
- A user attempts to vote without membership
- A user attempts to create an expense with zero or negative amount
- A trip has no date options yet
- A trip has no destination options yet
- A trip has no expenses yet
- A trip has only one member
- A Google login succeeds but profile initialization fails
- A user refreshes during an auth callback or after redirect

## Non-Functional Requirements
- The app must be mobile-friendly
- The app must be simple enough for first-time users
- Core pages should load quickly for normal web use
- Trip data must be protected by authenticated access
- Access control must be enforced at both application and data layers
- The app should show clear loading, empty, success, and error states

## Success Metrics
- Trip creation rate
- Invite acceptance rate
- Date vote participation rate
- Destination vote participation rate
- Expense entry completion rate
- Time from trip creation to first decision
- Time from trip creation to first expense entry

## Definition of MVP Done
- A new user can sign in with email or Google
- A signed-in user can create a trip
- Another signed-in user can join through an invite
- Trip members can vote on dates
- Trip members can vote on destinations
- Trip members can add expenses
- The app can display a settlement summary
- Core flows work on desktop and mobile web
