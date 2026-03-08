# API Specification

## Authentication
Authentication is managed by Supabase Auth.

Supported methods:
- Email sign-in
- Google sign-in

## Trips
- `POST /api/trips`
- `GET /api/trips/:tripId`
- `POST /api/trips/:tripId/join`

## Date voting
- `POST /api/trips/:tripId/date-options`
- `POST /api/trips/:tripId/date-votes`
- `GET /api/trips/:tripId/date-votes-summary`

## Destination voting
- `POST /api/trips/:tripId/destination-options`
- `POST /api/trips/:tripId/destination-votes`
- `GET /api/trips/:tripId/destination-votes-summary`

## Expenses
- `POST /api/trips/:tripId/expenses`
- `GET /api/trips/:tripId/expenses`
- `GET /api/trips/:tripId/settlement`
