# Phase 1 UX Specification: Auth and Profile

## 1. Overall UX Goal
Create a frictionless, high-speed onboarding experience that gets users into their first trip or dashboard in under 30 seconds. The UI follows a "Soft UI Evolution" aesthetic—clean, sophisticated, and mobile-first, using a "Sky Blue" and "Adventure Orange" palette to evoke a sense of travel and excitement.

## 2. Screen List

### 2.1 Landing Page (`/`)
*   **Hero Section:** High-impact headline "Group trips, coordinated." with a clear value proposition.
*   **Primary CTA:** "Start Planning" (Adventure Orange button).
*   **Secondary CTA:** "Sign In" (Outline button).
*   **Social Proof:** Simple logos or "Join 10,000+ travelers" text (Placeholder for MVP).

### 2.2 Login Page (`/auth/login`)
*   **Header:** "Welcome to Len Keo Di."
*   **Primary Action:** "Continue with Google" (Large button with Google brand icon).
*   **Secondary Action:** "Magic Link via Email" (Input field + "Send Link" button).
*   **Legal:** Small text links to Terms and Privacy.

### 2.3 Auth Callback (`/auth/callback`)
*   **Loading State:** Full-screen centered spinner or a "Setting up your passport..." message with a progress bar.

### 2.4 Dashboard (`/dashboard`)
*   **Empty State:** 
    *   Illustration: A suitcase or map.
    *   Message: "No trips planned yet. Where to next?"
    *   CTA: "+ Create a Trip".
*   **Populated State:** 
    *   Grid of Trip Cards (Bento style).
    *   Card details: Trip Name, Status (Planning/Confirmed), Member count.

### 2.5 Profile Page (`/profile`)
*   **Display:** User Avatar (from Google), Email (Read-only).
*   **Edit Field:** `display_name` (Input with "Save" button).
*   **Logout:** "Sign Out" button at the bottom.

### 2.6 Invite Preview (`/invite/[token]`) - Public
*   **Header:** "You're invited to [Trip Name]!"
*   **Subhead:** "Join [N] friends to vote on dates and destinations."
*   **CTA:** "Sign in to Join" (Redirects to `/auth/login?redirect=/invite/[token]`).

---

## 3. User Flow

### 3.1 New User Onboarding
1.  **Landing (`/`)** -> User clicks "Start Planning".
2.  **Login (`/auth/login`)** -> User chooses "Google".
3.  **Auth Provider** -> User approves Google login.
4.  **Callback (`/auth/callback`)** -> App exchanges code for session, DB trigger creates profile.
5.  **Dashboard (`/dashboard`)** -> User sees empty state.

### 3.2 Invited Guest Flow
1.  **Invite Link** -> User lands on Public Preview (`/invite/[token]`).
2.  **CTA** -> User clicks "Sign in to Join".
3.  **Login (`/auth/login`)** -> User signs in.
4.  **Callback** -> Redirects back to `/invite/[token]` (now authenticated).
5.  **Join Logic (Phase 2)** -> User joins and lands on Trip Dashboard.

---

## 4. State Definitions

| State | Visual Feedback | Component |
|---|---|---|
| **Loading (Initial)** | Skeleton blocks for cards | `SkeletonCard` |
| **Loading (Action)** | Spinner inside button | `ButtonLoader` |
| **Empty Dashboard** | Suitcase Illustration + Welcome Text | `EmptyDashboard` |
| **Error (Auth)** | Toast: "Failed to sign in. Please try again." | `Toast` |
| **Success (Profile)** | Toast: "Profile updated successfully." | `Toast` |

---

## 5. Component Recommendations

### 5.1 Design System Tokens (from MASTER.md)
*   **Primary Action:** `#0EA5E9` (Sky Blue)
*   **Primary CTA:** `#F97316` (Adventure Orange)
*   **Background:** `#F0F9FF`
*   **Text:** `#0C4A6E`
*   **Typography:** Bodoni Moda (Headings), Jost (Body).

### 5.2 Key Components
*   **SoftCard:** Card with `bg-white`, `shadow-sm`, and `rounded-2xl`. Subtle hover scale `1.02`.
*   **AdventureButton:** Rounded-full button with gradient background or solid orange.
*   **SkyInput:** Light blue border (`border-sky-100`) that glows on focus.

---

## 6. Edge Cases

1.  **Invalid/Expired Magic Link:** User lands on `/auth/login` with an error message "Link expired. Please request a new one."
2.  **Google Login Canceled:** Return to `/auth/login` with no error, just the choice screen.
3.  **Direct Navigation to Dashboard (Unauth):** Middleware redirects to `/auth/login` and appends `?redirect=/dashboard`.
4.  **Profile Update Conflict:** If the user tries to save an empty `display_name`, show a validation error "Name cannot be empty."

---

## 7. Handoff Notes for Codex Implementation

*   **Auth Provider:** Use Supabase Auth with Google OAuth and Magic Link.
*   **Middleware:** Implement `middleware.ts` to protect `/dashboard` and `/profile`. Redirect unauthenticated users to `/auth/login`.
*   **Profile Sync:** Rely on the `on_auth_user_created` Postgres trigger to create the `profiles` row. The frontend should handle the case where `profile` might be `null` for a split second (loading state).
*   **Routing:** 
    *   `/auth/login` - Choice page.
    *   `/auth/callback` - Route handler for Supabase.
    *   `/dashboard` - Authenticated view.
    *   `/profile` - Authenticated settings.
*   **Performance:** Use Next.js Server Components for the Dashboard to fetch trips, and Client Components for the Profile edit form.
