# Project memory

## Product intent & audience

- StockGo: full-stack inventory management web app (React + Vite, Node-style backend, PostgreSQL/Supabase) with JWT auth and stock tracking.
- Single shared warehouse: all logged-in users see the same inventory data.
- Core entities: products, inbound/outbound vouchers (phiếu nhập/xuất), users.
- Business rules (user-confirmed):
  - Voucher detail lines: product + quantity only, no unit price. Voucher header: id + created date + lines (minimal).
  - Prices and stock quantities are integers (VND; unit-free quantity).
  - Delete a product that has vouchers → block with a clear error (option a).
  - Outbound beyond stock → reject whole voucher; stock never negative; voucher + lines + stock update in one transaction (all-or-nothing).
  - Search: single input, matches name OR SKU.
  - Dashboard: only 2 metrics — total products, total stock.
  - Seed data: 10 sample products + demo account `demo@stockgo.com` / `Demo@12345`.
- Registration fields: email, password (min 8 chars), display name.

## Brand personality & voice

- Clean, trustworthy, production-quality; Vietnamese-language UI/UX copy.
- Brand name "StockGo" in tab title, navbar, login page.
- No purple tones (explicit user preference).

## Visual design & UX direction

- Clean, non-cookie-cutter; Tailwind + lucide-react icons (per `.bolt/prompt`; no extra UI/icon packages).
- Layout: navbar with menu of all pages + logged-in user's name; dedicated 404 page.
- Routes: `/login` (sign in) and `/signin` (register) separate; `/dashboard`, `/products` (+ create/edit), inbound/outbound pages.
- Products: table (name, SKU, price, stock) + single search box; forms with frontend + backend validation, edit page pre-fills values.
- Delete uses a confirmation modal; successful delete updates list immediately; blocked deletes show clear error.
- Loading states on API calls; user-friendly errors on failure/disconnection; dashboard metrics update after changes.
- Responsive mobile/tablet/desktop; accessible: contrast, labeled fields, keyboard operable.
- Checklist codes (A/P/I/O/N/Q) — report blocked items by code and stop; never substitute silently.

## Decisions, constraints & rationale

- Auth: self-implemented (not Bolt's built-in). bcryptjs **only for passwords**; refresh tokens are long random strings hashed with **SHA-256** before storage in `refresh_tokens` (no bcrypt for tokens).
- Refresh token cookie: `httpOnly`, `Secure`, `SameSite=None`, **Path limited to `/auth/refresh` and `/auth/logout`** (cross-domain frontend/API — user approved). Refresh reuse detection → revoke all of that user's sessions.
- Access token JWT contains **only the user's id**; 15 min expiry; refresh 7 days with rotation. Separate `ACCESS_TOKEN_SECRET` / `REFRESH_TOKEN_SECRET` in env vars. CORS: single origin, `credentials: include`, no wildcards.
- DB schema: `users`, `refresh_tokens` (hash, expiry, revoked status, replaced-by), `products` (unique SKU), `inbound`/`outbound` headers, `inbound_items`/`outbound_items`. DB-level constraints: unique SKU/email, non-negative price/stock, quantity > 0, FKs block product deletion. RLS on all tables, no Data API policies — access only via API service role with its own JWT verification.
- Backend: single `api` Edge Function routing to routes/controllers/models/middleware (`verifyJwt`, `validate`, `errorHandler`); parameterized queries; proper HTTP status codes.
- Frontend: **React + TypeScript** + Tailwind; zustand (auth store, no persist); axios interceptor: attach Bearer, on 401 call `/auth/refresh` once, queue requests, retry; failed refresh → clear session, redirect `/login`. `ProtectedRoute` waits for `isInitializing`; session restored via `/auth/refresh` + `/auth/me`. `/auth/me` returns id/email/display_name/created_at, never secrets.
- Path alias `@/` → `src/` (per `.bolt/prompt`).
- Workflow: strict phase order; each phase ends with a report and stops until user replies **"TIẾP"**; plan approved only after "ĐỒNG Ý"; no changes without approval; README with setup/env/seed info.
- User communicates in Vietnamese; responses in Vietnamese.

## Open questions & assumptions

- User approved plan ("ĐỒNG Ý") with 3 adjustments (bcryptjs-for-passwords-only, cookie Path restriction, React+TS, minimal JWT) — all incorporated.
- bcryptjs verified working in this environment (A6/Q2 not blocked).
- **Giai đoạn 1 complete** (DB migration + constraints + RLS + seed: 10 products, demo user) and reported; awaiting user's "TIẾP" to start Giai đoạn 2 (backend auth). Phases 2–9 pending.
- Checklist items needing browser testing (e.g., A25 DevTools) self-checked by the user; assistant has no browser access.
- Assumption: Supabase Edge Functions + Postgres migrations are the accepted backend/DB environment.