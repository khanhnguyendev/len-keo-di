# Agents

## Goal
Dùng AI agent để hỗ trợ tạo tài liệu, sinh code khung và review consistency.

## Agent roles
- Planner Agent: đọc PRD và UX flow, đề xuất feature breakdown.
- Backend Agent: sinh schema, RLS, API contract.
- Frontend Agent: sinh UI structure, route tree, component plan.
- Reviewer Agent: kiểm tra consistency giữa docs.

## Rules
- Không sửa PRD nếu không có yêu cầu rõ ràng.
- Mọi thay đổi schema phải phản ánh vào API spec.
- Mọi thay đổi flow phải phản ánh vào UX docs.
