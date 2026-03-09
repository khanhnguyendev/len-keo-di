# Phase 2 UX Specification: Trips and Invites

## 1. Overall UX Goal
Establish the "Trip Workspace" as the central hub for group collaboration. The transition from Dashboard to Workspace should feel like entering a shared office or war room. The invite flow must be seamless, making it effortless to bring friends into the planning process.

## 2. Screen List

### 2.1 Dashboard (Trip List) (`/dashboard`)
*   **Trip Grid:** Bento-style layout of cards.
*   **Trip Card:**
    *   **Header:** Trip Name (e.g., "Da Lat Getaway").
    *   **Status Badge:** "Planning" (Soft Blue) or "Confirmed" (Success Green).
    *   **Metadata:** Date range (if set), member count.
    *   **Visual:** Subtle background pattern or placeholder color based on trip ID.
*   **Primary Action:** Floating Action Button (FAB) or high-contrast card: "+ New Trip".

### 2.2 Create Trip (`/dashboard` modal or `/trips/create`)
*   **Form:**
    *   **Name (Required):** High-focus input.
    *   **Description (Optional):** Multiline input for general goals.
    *   **Draft Dates (Optional):** Simple date range selector (start/end).
*   **CTA:** "Create Trip" (Adventure Orange).

### 2.3 Trip Workspace (`/trips/[tripId]`)
*   **Header:** 
    *   Trip Name + Edit Icon.
    *   Member Avatars (Horizontally stacked with "+N" if many).
    *   "Invite" Button (Secondary Sky Blue).
*   **Navigation Tabs (Placeholders for MVP Phases):**
    *   **Overview (Active):** Summary of the trip.
    *   **Dates:** (Phase 3).
    *   **Destinations:** (Phase 4).
    *   **Expenses:** (Phase 5).
*   **Overview Content:**
    *   Welcome card: "Let's start planning!"
    *   Instructional empty state for the next step (Invite friends).

### 2.4 Invite Generation & Sharing (`/trips/[tripId]` modal)
*   **Modal Header:** "Invite your friends".
*   **Visual:** Illustration of sharing or connection.
*   **URL Component:** Read-only input with a "Copy Link" button.
*   **Status:** "Anyone with this link can join as a member."
*   **Control:** "Deactivate link" (Red text, subtle).

### 2.5 Public Invite Preview (`/invite/[token]`)
*   **Header:** "Join [Trip Name]!"
*   **Trip Summary:** Show description and creator avatar.
*   **Context:** "Plan dates, vote on destinations, and split costs together."
*   **CTA:** "Sign in to join" (if unauth) or "Join Trip" (if auth).

### 2.6 Join Success/Confirmation (`/invite/[token]` state or `/trips/[tripId]/welcome`)
*   **Success Message:** "You're in! Welcome to the group."
*   **Animation:** Confetti or subtle scale-up of the trip icon.
*   **CTA:** "Go to Workspace".

---

## 3. User Flow

### 3.1 Trip Creation
1.  **Dashboard** -> Click "+ New Trip".
2.  **Form** -> Enter name and description.
3.  **Submit** -> Redirected instantly to **Trip Workspace**.
4.  **Onboarding** -> Toast: "Trip created! Time to invite your friends."

### 3.2 Inviting Others
1.  **Trip Workspace** -> Click "Invite".
2.  **Modal** -> Click "Copy Link".
3.  **Sharing** -> User sends link via external chat (WhatsApp, Zalo, etc.).

### 3.3 Joining a Trip
1.  **Public Preview** -> Invited user opens link.
2.  **Auth** -> User signs in (if not already).
3.  **Join** -> App automatically joins user to the trip.
4.  **Welcome** -> User lands in the **Trip Workspace**.

---

## 4. State Definitions

| State | Visual Feedback | Component |
|---|---|---|
| **Loading (Workspace)** | Skeleton header and tab content | `WorkspaceSkeleton` |
| **Empty Dashboard** | "No trips yet" illustration + "Create Trip" button | `EmptyDashboard` |
| **Joining State** | Full-screen "Validating invite..." | `FullscreenLoader` |
| **Invite Copied** | Toast: "Link copied to clipboard!" | `Toast` |
| **Invalid Invite** | Error: "This invite link is no longer active." | `ErrorState` |

---

## 5. Component Recommendations

### 5.1 Dashboard Components
*   **BentoTripCard:** `bg-white`, `shadow-sm`, `p-6`, `rounded-3xl`. Includes a status chip in the top right.
*   **NewTripButton:** Large dashed border card or primary color FAB.

### 5.2 Workspace Components
*   **AvatarStack:** Overlapping circle avatars (max 5 visible, then +N).
*   **StickyHeader:** Trip header that stays visible on scroll.
*   **TabNav:** Horizontal scrolling tabs for mobile.

### 5.3 Invite Components
*   **CopyInput:** Input with `readOnly` and an `IconButton` (Lucide `Copy` icon).

---

## 6. Edge Cases

1.  **Joining twice:** If a user is already a member and opens the link, redirect them directly to the Workspace without showing the "Join" button.
2.  **Owner deactivating link:** If the owner deactivates the link, existing members are NOT affected, but new joins are blocked (404/Inactive state).
3.  **Unauthenticated Join:** After auth, ensure the user is redirected back to the invite join logic, not just to the Dashboard.
4.  **Empty Trip Name:** Form validation prevents submission if name is missing.

---

## 7. Handoff Notes for Codex Implementation

*   **API Routes:**
    *   `GET /api/trips` - List for dashboard.
    *   `POST /api/trips` - Create trip.
    *   `GET /api/trips/[id]` - Workspace detail.
    *   `POST /api/trips/[id]/invites` - Generate link.
    *   `GET /api/invites/[token]/preview` - Public preview info.
    *   `POST /api/invites/[token]/join` - The join action.
*   **Routing:** 
    *   Workspace at `/trips/[id]`.
    *   Invite at `/invite/[token]`.
*   **Naming:** Consistently use "Workspace" for the trip detail view and "Dashboard" for the trip list view.
*   **State Management:** Use optimistic updates for trip creation to make the UI feel instantaneous.
