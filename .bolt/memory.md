# Project memory

## Product intent & audience

- StockGo: ứng dụng quản lý kho hàng (sản phẩm, phiếu nhập/xuất, thống kê), phục vụ như bản "do AI xây dựng" trong một nghiên cứu so sánh với bản code tay.
- Repo: `https://github.com/Unname010203/StockGo`, nhánh làm việc: `research/ai-bolt`. Yêu cầu ban đầu: chỉ đọc/review codebase, chưa thay đổi gì.

## Brand personality & voice

- Chưa có thông tin nhận diện thương hiệu riêng; nội bộ nghiên cứu, giọng trả lời kỹ thuật, thực tế.

## Visual design & UX direction

- Frontend (React + TS + Vite + Tailwind) hiện vẫn là template mặc định — chưa có UI thực nào được dựng.
- Toàn bộ giao diện người dùng còn thiếu: trang đăng nhập/đăng ký, dashboard, danh sách/thêm/sửa sản phẩm, phiếu nhập/xuất, ProtectedRoute, interceptor tự refresh token, Zustand store.

## Decisions, constraints & rationale

- Stack: React + TypeScript + Vite + Tailwind CSS; backend là 1 Supabase Edge Function duy nhất (`supabase/functions/api`) tổ chức theo lớp routes → controllers → models → middleware.
- DB: Supabase/PostgreSQL với 2 migration (tạo bảng + dữ liệu mẫu). Bảng: `users`, `refresh_tokens`, `products`, `inbound`/`outbound` + các bảng chi tiết dòng phiếu.
- Xác thực tự xây: JWT access token 15 phút (trả trong body) + refresh token 7 ngày (cookie httpOnly, lưu băm SHA-256 trong `refresh_tokens`, có xoay vòng và phát hiện reuse), mật khẩu băm bcrypt.
- RLS bật trên mọi bảng nhưng không có policy — mọi truy cập dữ liệu đi qua Edge Function dùng service role sau khi xác thực token (quyết định có chủ ý, không phải sơ hở).
- Backend đã hoàn thành: auth đầy đủ (đăng ký, đăng nhập, refresh, logout, `GET /auth/me`); CRUD sản phẩm với tìm kiếm theo tên/SKU và chặn xóa sản phẩm đã có phiếu nhập/xuất.
- Đã bổ sung `GET /stats` (qua middleware JWT, đúng cấu trúc routes/controllers/models) trả đúng 2 số: `totalProducts` và `totalQuantity` — Edge Function `api` đã deploy thành công. User yêu cầu tối giản: không thêm số liệu, không refactor, không sửa file ngoài phạm vi, không test.
- Chưa có: routes nghiệp vụ `inbound`, `outbound`; toàn bộ frontend.
- Lưu ý lệch tài liệu: `Plan.md` mô tả Express + axios + Node.js, nhưng bản triển khai thực tế dùng Supabase Edge Function thay thế — Plan.md chỉ mang tính tham khảo lộ trình.

## Open questions & assumptions

- Chưa rõ phần nào làm trước khi có hướng dẫn tiếp theo: dựng frontend hay thêm backend inbound/outbound.
- Giả định: tiếp tục làm việc trên nhánh `research/ai-bolt`; hướng dẫn toàn cục trong `.bolt/prompt` (JSX, Tailwind, lucide-react, alias `@/`) áp dụng cho phần frontend sắp dựng.