# Project memory

## Product intent & audience

- Trọng tâm: dự án **StockGo** (nguồn từ `https://github.com/Unname010203/StockGo`, branch `research/ai-bolt`) — trang quản lý kho hàng dùng cho bài nghiên cứu so sánh code viết tay vs. code AI (theo `Plan.md`). Branch này là bản AI làm dở theo từng giai đoạn.
- Mã nguồn nằm ở **thư mục gốc** project (`src/`, `supabase/`, `Plan.md` ngay `/home/project/`). `.bolt/config.json` và `.bolt/prompt` của repo được giữ ở gốc.

## Brand personality & voice

- Trợ lý trả lời bằng tiếng Việt, giọng thân thiện, trực tiếp.

## Visual design & UX direction

- Frontend dùng React + Vite + Tailwind (chưa có UI thật, vẫn là nội dung mẫu).

## Decisions, constraints & rationale

- **Kiến trúc StockGo:**
  - Backend: Supabase Edge Function `api` (Deno), tách routes → controllers → models, middleware JWT + validate dữ liệu (email, mật khẩu ≥ 8 ký tự, giá/số lượng nguyên không âm, SKU ≤ 100 ký tự).
  - Auth: đăng ký/đăng nhập/refresh token có rotation, phát hiện tái sử dụng token → thu hồi toàn bộ phiên, đăng xuất, `/auth/me`. Access token là JWT HS256; refresh token lưu băm SHA-256 trong DB, cookie httpOnly, Path=`/functions/v1/api/auth`, Max-Age 7 ngày.
  - DB: 7 bảng (users, refresh_tokens, products, inbound, outbound, inbound_items, outbound_items), ràng buộc chặn giá/tồn âm và trùng SKU/email. RLS bật nhưng không có chính sách — cố ý: mọi truy cập qua Edge Function dùng service role.
  - Products API: xem danh sách (tìm kiếm tên/SKU), chi tiết, thêm, sửa, và **DELETE `/products/:id`** (đã thêm): 404 nếu không tồn tại; trả lỗi **P12** (409, thông báo rõ ràng) nếu sản phẩm đã có trong phiếu nhập/xuất; ngược lại xóa. Đã deploy lại Edge Function, **chưa test**.
- **Môi trường:**
  - Git bị chặn → code được tải qua file nén GitHub.
  - Migration + seed đã chạy: 7 bảng, 10 sản phẩm, tài khoản demo `demo@stockgo.com` / `Demo@12345`.
  - Edge Function `api` đã deploy, đủ biến môi trường (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`; khóa ký token có cơ chế dự phòng trong `tokens.ts`); `CORS_ORIGIN` chưa đặt → CORS chặn origin ngoài (chỉ ảnh hưởng trình duyệt).
- **Đã xác thực chạy thật trước đó:** `POST /auth/login` demo → 200, trả `accessToken` + user; cookie refresh httpOnly, Secure, SameSite=None, 7 ngày.
- Cách làm việc: người dùng giao từng bước nhỏ, yêu cầu báo ngắn (thường 1 dòng), **không test khi bị cấm, không refactor, không sửa file khác**; lỗi thì đọc log thật, không đoán.

## Open questions & assumptions

- Các phần chưa làm trong Plan.md: phiếu nhập/xuất kho, thống kê dashboard, frontend.
- Giả định: người dùng sẽ chỉ dẫn bước tiếp theo; behavior của DELETE mới chưa được xác minh bằng request thật.