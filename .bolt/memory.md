# Project memory

## Product intent & audience

- Project: StockGo — stock/inventory management (products, inbound/outbound vouchers with detail lines), Supabase Edge Functions backend (`api` function: routes → controllers → models), repo `Unname010203/StockGo`.
- User is a developer working in Vietnamese; expects concise Vietnamese responses (task asks for a 3-line completion report).
- Completed task: GET/POST `/inbound` and `/outbound` — list vouchers with detail lines (product + quantity, no unit price); create with `{productId, quantity}` lines, non-empty array, merged per product before validation, integer > 0, product must exist; atomic voucher creation with stock update via plpgsql functions called through `rpc`; errors 400/404/409 with Vietnamese messages. No frontend, no /stats, no tests, no refactoring.

## Brand personality & voice

- N/A (backend-focused project).

## Visual design & UX direction

- N/A — backend/API work only.

## Decisions, constraints & rationale

- Strict scope discipline: read only designated convention files (products routes/controller/model, routes/index.ts, init schema migration for products/inbound/outbound/items tables); no GitHub reads, no full-project exploration, no rewrites/refactors.
- New endpoints mirror existing routes/controllers/models pattern; every route passes JWT middleware (`middleware/verifyJwt.ts`); new routes registered in `routes/index.ts`.
- Multi-statement transaction logic lives in one new migration file containing plpgsql functions `create_inbound_voucher` / `create_outbound_voucher` (rows locked with `FOR UPDATE`, atomic, stock never negative), invoked via `rpc` from models. Migration was run successfully.
- Edge Function `api` deployed successfully.
- Shared line-validation helper file `voucherLines.ts` was created for both controllers (new file, not a refactor); removed unused `ApiError` imports in the controllers.
- POST body convention: lines wrapped in an `{ "items": [...] }` field.
- Error mapping: 400 invalid/empty body or lines, 404 missing product, 409 insufficient stock — all with Vietnamese messages.

## Open questions & assumptions

- Assumed duplicate-product line merging happens before validation checks (per task wording).
- Convention-file details (exact naming/error conventions from products controller/model) were observed but not recorded; new code assumed to mirror them exactly.
- Next task scope unknown; no pending deploys or known blockers.