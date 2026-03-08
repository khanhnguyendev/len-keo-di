# Architecture

## Stack
- Next.js with App Router
- Vercel for hosting and deployment
- Supabase Auth for authentication
- Google login through Supabase Auth providers
- Supabase Postgres for data storage
- Supabase Storage for optional file assets

## High-level architecture
- The frontend is built with Next.js and deployed on Vercel.
- Authentication is handled by Supabase Auth.
- The app supports both email-based sign-in and Google sign-in.
- Business logic is handled through server actions or route handlers where needed.
- Supabase Postgres stores trips, memberships, votes, and expenses.
- Row Level Security protects trip data based on membership.

## Principles
- Optimize for free-tier services first
- Keep the MVP simple
- Avoid a separate backend unless clearly needed
- Treat documentation as the source of truth
