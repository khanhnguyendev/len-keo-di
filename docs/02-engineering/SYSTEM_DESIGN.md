# System Design

## Main modules
- Authentication
- Trip management
- Date voting
- Destination voting
- Expense splitting

## Key decisions
- Use Supabase Auth for email and Google login
- Use invite links for lightweight onboarding
- Protect data access with Row Level Security
- Keep voting modules independent for simpler iteration

## Risks
- Incorrect RLS rules may expose trip data
- Expense calculations can become complex if the schema is too loose
- Provider login configuration may cause environment mismatches between local and production
