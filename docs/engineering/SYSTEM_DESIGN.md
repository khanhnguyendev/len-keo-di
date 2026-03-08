# System Design

## Main modules
- Authentication
- Trip management
- Voting
- Expense splitting

## Key decisions
- Dùng Supabase RLS để bảo vệ dữ liệu theo trip membership.
- Dùng invite link để onboarding nhanh.
- Tách vote ngày và vote điểm đến thành module độc lập.

## Risks
- Sai rule RLS có thể lộ dữ liệu.
- Query expense phức tạp nếu thiết kế schema không tốt.
