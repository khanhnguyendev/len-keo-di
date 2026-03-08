# Deployment

## Goal
This document explains how to deploy Len Keo Di using Vercel and Supabase.

## Deployment stack
- Next.js app deployed on Vercel
- Supabase for Auth, Postgres, and optional Storage

## Deployment flow
1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Configure environment variables.
4. Deploy the project.
5. Update Supabase auth URLs and Google provider settings if needed.
6. Run post-deploy verification.

## Vercel deployment checklist
- Repository connected to Vercel
- Framework detected as Next.js
- Required environment variables added
- Production domain confirmed
- Redeploy triggered after environment variable changes

## Supabase deployment checklist
- Production project created
- Database schema applied
- Auth providers configured
- Site URL configured
- Redirect URLs configured
- Row Level Security enabled and tested

## Google login deployment notes
- Add your production app URL to Authorized JavaScript origins in Google Cloud.
- Add the Supabase callback URL to Authorized redirect URIs.
- Copy the Google client ID and client secret into the Supabase Google provider settings.
- Verify Google login in both local and production environments.

## Post-deploy verification
- Email login works
- Google login works
- Auth session persists correctly
- Trip creation works
- Invite join flow works
- Date voting works
- Destination voting works
- Expense creation works
- Settlement summary works

## Common deployment pitfalls
- Missing environment variables
- Wrong `NEXT_PUBLIC_SITE_URL`
- Missing redirect URL entries
- Google OAuth callback mismatch
- Changes to Vercel environment variables without redeploying
