# Phase 3: Date Voting UX Specification

## 1. Overall UX Goal
The goal of Phase 3 is to provide a low-friction, collaborative way for a group to converge on travel dates. The UX should emphasize transparency (seeing who voted for what) and clarity for the Trip Owner to make a final decision based on group consensus.

## 2. Screen List

### 2.1 Trip Dashboard - Dates Section
The main workspace where members see and interact with date proposals.
- **Header:** "When are we going?"
- **List:** Cards for each proposed date range.
- **Primary Action:** "Add Dates" button.
- **Empty State:** Visual placeholder when no dates are proposed.

### 2.2 Add Date Option (Modal/Drawer)
A lightweight form to propose a new date range.
- **Inputs:** Start Date, End Date.
- **Actions:** "Add Option", "Cancel".

### 2.3 Vote Details (Optional/Hover)
A way to see the specific members who voted for a date range (if not fully visible on the card).

## 3. User Flow

### 3.1 Proposing Dates
1. Member clicks **"Add Dates"** on the Trip Dashboard.
2. A bottom drawer (mobile) or modal (desktop) appears.
3. User selects a start and end date using a simple calendar picker.
4. User clicks **"Add Option"**.
5. The drawer closes, and the new option appears at the top of the list with a "New" badge or subtle highlight.

### 3.2 Voting & Unvoting
1. Member views the list of date options.
2. Member clicks the **Vote** button (Heart or Checkmark icon) on an option.
   - **Immediate Feedback:** Vote count increments, button shifts to a "voted" state (filled color).
3. Member clicks the **Vote** button again to unvote.
   - **Immediate Feedback:** Vote count decrements, button returns to outline state.

### 3.3 Finalizing Dates (Trip Owner Only)
1. The Trip Owner sees a **"Finalize"** or **"Select"** button on each date option card.
2. Owner clicks "Select" on the winning date.
3. A confirmation appears: "Set these as the final dates for the trip?"
4. Upon confirmation, the selected date card is pinned to the top or highlighted with a "CONFIRMED" badge.
5. Other options are visually de-emphasized but remain visible for reference.

## 4. State Definitions

### 4.1 Loading States
- **Section Loading:** Skeleton screens for the date cards.
- **Action Loading:** Disable the vote button and show a small spinner during the API call.

### 4.2 Empty State
- **No Dates:** "No dates suggested yet. When should we go?"
- **Action:** Prominent "Add Date Proposal" button.

### 4.3 Error States
- **Validation Error:** "End date cannot be before start date" (shown in Add Date drawer).
- **Network Error:** Toast message: "Failed to save vote. Please try again."

### 4.4 Finalized State
- **Member View:** Selected date is highlighted. Voting is disabled/hidden for the selected option.
- **Owner View:** Option to "Change Final Date" if needed (re-opens selection).

## 5. Component Recommendations

### 5.1 Date Option Card
- **Layout:** Horizontal layout on mobile.
- **Content:**
  - Date Range (e.g., "Apr 10 – Apr 13, 2026")
  - Duration (e.g., "3 nights")
  - Proposer: "Suggested by [Name]"
  - Vote Count: Large number next to the action button.
  - Voter Avatars: Small stack of avatars for members who voted.
- **Owner Action:** "Select as Final" button (visible only to owner).

### 5.2 Date Range Picker
- **Mobile:** Single-column scrollable calendar.
- **Desktop:** Two-month side-by-side view.
- **Constraint:** Prevent selection of past dates.

### 5.3 Winner Badge
- A clear, high-contrast label (e.g., Green/Gold) indicating "OFFICIAL DATES".

## 6. Edge Cases
- **Tie Votes:** Visual indicator (e.g., "Most Popular") on all top-voted options.
- **Overlapping Dates:** No system restriction, but UI should make it clear so users don't vote for contradictory ranges.
- **Date Changes:** In MVP, date options cannot be edited. User must add a new one and the owner can select it.
- **Owner is the only voter:** Allow finalization even with 1 vote.

## 7. Handoff Notes for Codex Implementation

### 7.1 Backend Mapping
- **Fetch Options:** Use `GET /api/trips/:tripId/date-options`.
- **Add Option:** Use `POST /api/trips/:tripId/date-options` with `start_date` and `end_date`.
- **Vote:** Use `POST /api/trips/:tripId/date-options/:optionId/vote`.
- **Unvote:** Use `DELETE /api/trips/:tripId/date-options/:optionId/vote`.
- **Finalize:** Use `PATCH /api/trips/:tripId` with `{ selected_date_option_id: "uuid" }`.

### 7.2 UI Behavior
- **Optimistic Updates:** Implement optimistic UI for voting/unvoting to ensure the app feels snappy on mobile.
- **Avatars:** Use the `profiles` data (display_name, avatar_url) returned in the date options list to render voter circles.
- **Owner Check:** Only show the "Select as Final" button if `trip_members.role == 'owner'` for the current user.
- **Refresh:** Re-fetch the trip details after finalization to update the global trip status if the owner also decides to confirm the trip.
