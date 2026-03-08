# Database Schema

## Core tables
- profiles
- trips
- trip_members
- trip_invites
- trip_date_options
- trip_date_votes
- destination_options
- destination_votes
- expenses
- expense_participants

## Notes
- `profiles` extends the authenticated user record for app-specific profile data.
- A trip has many members.
- A trip has many date options and destination options.
- Votes belong to one user and one option.
- One expense can be shared by all members or a subset of members.

## Constraints
- A user can only vote once per option.
- Only trip members can vote or add expenses.
- Invite tokens must be unique.
- Each profile should map to one authenticated user.
