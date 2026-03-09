# UX Specification: Phase 4 — Destination Voting

## 1. Overall UX Goal
The goal of Destination Voting is to provide a collaborative and visual way for trip members to propose, compare, and decide on a destination. It mirrors the simplicity of Date Voting while allowing for descriptive context, ensuring that the group can reach a consensus quickly before the Trip Owner finalizes the choice.

## 2. Screen & Section List
Destination voting lives primarily within the **Trip Workspace** (`/trips/[tripId]`), alongside Date Voting and Expenses.

### 2.1 Destination Section
- **Header:** "Where are we going?"
- **Action:** "Add Destination" button (Primary or secondary depending on state).
- **List:** A vertical or grid layout of Destination Cards.
- **Summary:** A "Leaderboard" or "Top Choice" indicator if votes exist.

### 2.2 Add Destination (Modal or Inline Form)
- **Fields:** 
    - `Name` (Required, e.g., "Da Lat", "Phu Quoc")
    - `Description` (Optional, e.g., "Great for hiking and coffee", "Beach vibes and seafood")
- **Actions:** "Suggest Destination", "Cancel".

### 2.3 Destination Option Card
- **Content:**
    - Destination Name (Title).
    - Description (Text, supporting multi-line).
    - Proposer Info (Small avatar + "Proposed by [Name]").
    - Vote Count & Toggle Button.
    - Voter Avatars (Row of small avatars of people who voted).
- **Owner-Only Actions:**
    - "Select as Final Destination" button (Visible only to Trip Owner).

## 3. User Flow

1. **Discovery:** User enters the Trip Workspace and scrolls to the Destination section.
2. **Proposal:** User clicks "Add Destination", fills in the name and optional description, and submits. The list updates immediately (optimistic UI preferred).
3. **Engagement:** User browses proposed destinations, reading descriptions and seeing who else has voted.
4. **Voting:** User clicks the Vote button on one or more destinations. The button toggles state, the count updates, and the user's avatar is added/removed from the voter list.
5. **Decision (Owner):** The Trip Owner reviews the vote counts. Once a choice is clear, the Owner clicks "Select as Final Destination" on the preferred card.
6. **Finalization:** The selected destination is highlighted with a "Confirmed" or "Selected" badge. Other options may become secondary in visual prominence.

## 4. State Definitions

### 4.1 Empty State
- **Visual:** Illustration or icon representing a map or pin.
- **Copy:** "No destinations proposed yet. Where's the next adventure?"
- **Action:** Prominent "Add First Destination" button.

### 4.2 Loading State
- **Visual:** Skeleton cards for the destination list to prevent layout shift.

### 4.3 Active Voting State
- **Visual:** Standard Destination Cards with active vote buttons and real-time count updates.

### 4.4 Finalized State
- **Visual:** 
    - The selected card gets a distinct border (e.g., Brand Blue or Green) and a "Final Destination" badge.
    - Other cards remain visible but lose the "Select as Final" button.
    - Voting remains enabled (for interest) but the UI clearly indicates the decision is made.

### 4.5 Error States
- **Validation:** Inline errors for missing name or exceeding character limits.
- **API Failure:** Toast notification: "Failed to save vote. Please try again."

## 5. Component Recommendations

- **`DestinationCard`**: A clean card with `shadow-sm` or `border`.
- **`VoteToggleButton`**: A button that shows a filled heart/thumb or a "Voted" state with a count.
- **`VoterList`**: A horizontal stack of overlapping avatars (max 5, then "+N").
- **`FinalizedBadge`**: An absolute-positioned ribbon or badge in the top-right of the selected card.

## 6. Edge Cases & Considerations

- **Tie Votes:** If multiple destinations have the same top vote count, the "Leaderboard" section should show all of them as "Tie for 1st".
- **Changing Decisions:** The Trip Owner should be able to change the "Final Destination" by selecting a different one (replaces the previous selection).
- **Long Descriptions:** Truncate descriptions longer than 3 lines with a "Show more" toggle to keep cards uniform.
- **Duplicate Names:** Allow duplicate names but show a warning or differentiate by proposer to avoid confusion (e.g., two different "Da Lat" proposals with different plans).

## 7. Handoff Notes for Codex

- **API Integration:**
    - `GET /api/trips/[tripId]/destination-options`
    - `POST /api/trips/[tripId]/destination-options`
    - `POST/DELETE /api/trips/[tripId]/destination-options/[optionId]/vote`
    - `PATCH /api/trips/[tripId]` (to update `selected_destination_option_id`)
- **Data Shape:** Ensure the `voters` array is included in the GET response to render the `VoterList`.
- **Owner Logic:** Use the `role` from `trip_members` or `created_by` from the trip object to conditionally render the "Select as Final" button.
- **Reuse:** Leverage styles and logic patterns from the Date Voting implementation (Phase 3) for consistency.
