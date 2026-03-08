# Database Schema

## Core tables
- users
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
- Mỗi trip có nhiều thành viên.
- Mỗi trip có nhiều date options và destination options.
- Mỗi vote gắn với 1 user và 1 option.
- Mỗi expense có thể chia cho một tập con thành viên.

## Constraints
- Một user chỉ vote một lần cho mỗi option.
- User phải là member của trip mới được vote hoặc thêm expense.
