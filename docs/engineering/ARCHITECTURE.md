# Architecture

## Stack
- Next.js app router
- Vercel for deployment
- Supabase Auth
- Supabase Postgres
- Supabase Storage (optional)

## High-level architecture
- Client UI chạy trên Next.js.
- Server actions hoặc route handlers xử lý business logic nhẹ.
- Supabase chịu trách nhiệm auth, database, row-level security.

## Principles
- Tận dụng free tier.
- Hạn chế backend riêng.
- Documentation-first.
