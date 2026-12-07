# Project memory

## Product intent & audience

- StockGo: full-stack inventory management web app (React + Vite, Supabase Edge Function backend, PostgreSQL) with JWT auth and stock tracking.
- Single shared warehouse: all logged-in users see the same inventory data.
- Core entities: products, inbound/outbound vouchers (phiếu nhập/xuất), users.
- Business rules (user-confirmed):
  - Voucher detail lines: product + quantity only, no unit price. Voucher header: id + created date + lines (minimal).
  - Prices and stock quantities are integers (VND; unit-free quantity).
  - Deleting a product with vouchers → blocked with clear error.
  - Outbound beyond stock → reject whole voucher; stock never negative; voucher + lines + stock update in one transaction.
  - Search: single input, matches name OR SKU.
  - Dashboard: only 2 metrics — total products, total stock.
  - Seed: 10 sample products + demo account `demo@stockgo.com` / `Demo@12345`.
- Registration fields: email, password (min 8 chars), display name.

## Brand personality & voice

- Clean, trustworthy, production-quality; Vietnamese-language UI copy.
- Brand name "StockGo" in tab title, navbar, login page.
- No purple tones (explicit user preference).

## Visual design & UX direction

- Clean, non-cookie-cutter; Tailwind + lucide-react icons (per `.bolt/prompt`; no extra UI/icon packages).
- Navbar with menu of all pages + logged-in user's name; dedicated 404 page.
- Routes: `/login`, `/signin`, `/dashboard`, `/products` (+ create/edit), inbound/outbound pages.
- Products: table (name, SKU, price, stock) + single search box; forms with frontend + backend validation, edit page pre-fills values.
- Delete via confirmation modal; immediate list updates; blocked deletes show clear error.
- Loading states on API calls; friendly errors; dashboard metrics update after changes.
- Responsive mobile/tablet/desktop; accessible: contrast, labeled fields, keyboard operable.

## Decisions, constraints & rationale

- Auth: self-implemented. bcryptjs for passwords; refresh tokens hashed with SHA-256 in `refresh_tokens`; JWT contains only user id; TTLs 15 min access / 7 days refresh with rotation; reuse detection → revoke all user sessions.
- **Secrets (user-approved "phương án 2"):** JWT secrets derived via HMAC-SHA256 from platform's internal secret with distinct labels ("access-token"/"refresh-token"); env vars take priority if later set.
- **Cookie Path:** `/functions/v1/api/auth` (covers `/auth/refresh` and `/auth/logout`), applied on set and clear; HttpOnly, Secure, SameSite=None, Max-Age 604800. Deployed.
- Giai đoạn 2 verification complete (14/14 đạt): register, login, `/auth/me`, refresh rotation + reuse revocation, logout — all DB-verified. Accepted deviations: A10 partial (TTL via env fallback), Q2 partial (derived keys).
- CORS: no wildcard; only comma-separated origins in `CORS_ORIGIN` allowed. **Still unset; frontend will fail CORS until set (e.g. `http://localhost:5173`).**
- DB schema: `users`, `refresh_tokens`, `products` (unique SKU), inbound/outbound headers + items. Constraints: unique SKU/email, non-negative price/stock, quantity > 0, FKs block product deletion. RLS on all tables.
- Backend: single `api` Edge Function routing to routes/controllers/models/middleware (`verifyJwt`, `validate`, `errorHandler`); parameterized queries; proper HTTP status codes.
- **Giai đoạn 3 lượt 1/2 complete (deployed):** product CRUD read/write endpoints — `GET /products` (single search box, name OR SKU, parameterized), `GET /products/:id` (404 if missing), `POST /products`, `PUT /products/:id` (404 if missing, duplicate SKU → 409). All behind JWT middleware (401 without/invalid token); validation of required fields; price/stock integers ≥ 0. **DELETE deferred to lượt 2/2. Not tested.**
- Frontend: React + TypeScript + Tailwind; zustand auth store (no persist); axios interceptor with 401 → refresh queue + retry; `ProtectedRoute` waits for `isInitializing`; session restore via `/auth/refresh` + `/auth/me`.
- Workflow: strict phase order; each phase ends with a report and stops until user replies "TIẾP"; plan approved only after "ĐỒNG Ý"; no changes without approval; report blocked checklist items by code (A/P/I/O/N/Q), never substitute silently.
- User communicates in Vietnamese; responses in Vietnamese. Deploy updates reported in 1–2 lines per user preference.
- README with setup/env/seed info.

## Open questions & assumptions

- Đang ở Giai đoạn 3, lượt 2/2: chờ lệnh "TIẾP" để viết DELETE /products (kèm chặn xóa khi có voucher). Lượt 1 (GET/POST/PUT) đã deploy nhưng **chưa test** — test/xử lý lỗi có thể cần ở lượt sau nếu user yêu cầu.
- Phases 4–9 pending (vouchers, dashboard, etc.).
- `CORS_ORIGIN` chưa đặt — cần set trước khi test frontend.
- Strict scope discipline: mỗi lần chỉ làm đúng bước được yêu cầu; không refactor, không test khi bị cấm, không sửa file ngoài phạm vi, không sửa im lặng.
- `.env` gitignored; secrets chỉ trong `.env`/dashboard, không bao giờ trong code hoặc log.
- Checklist items needing browser testing self-checked by the user; assistant has no browser access.
- Assumption: Supabase Edge Functions + Postgres migrations are the accepted backend/DB environment.