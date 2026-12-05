/*
# StockGo - Initial schema

1. Plain-English summary
   Creates the base tables for the StockGo inventory app: users (accounts
   managed by our own API, not Supabase Auth), refresh tokens (hashed,
   with rotation and revocation support), products, and inbound/outbound
   stock vouchers with per-line detail items.

2. New Tables
   - `users`: id (uuid), email (unique), password_hash (bcrypt), display_name, created_at.
   - `refresh_tokens`: id, user_id (FK -> users, cascade), token_hash (SHA-256 hex),
     expires_at, revoked_at (nullable), replaced_by (id of the token that replaced this one
     during rotation), created_at.
   - `products`: id, name, sku (unique), price (integer, VND, >= 0),
     quantity (integer stock, >= 0), created_at.
   - `inbound` / `outbound`: voucher headers, minimal: id + created_at.
   - `inbound_items` / `outbound_items`: voucher lines: voucher_id (FK, cascade),
     product_id (FK, restrict so products with vouchers cannot be deleted), quantity (> 0).

3. Constraints (business rules at DB level)
   - products.price >= 0 and products.quantity >= 0 (never negative).
   - items.quantity > 0 (no zero or negative voucher lines).
   - unique SKU per product, unique email per user.

4. Security
   - RLS enabled on every table with NO policies: the anon-key Data API
     cannot read or write anything. All business access goes through the
     `api` Edge Function using the service role, which verifies access
     tokens itself before touching the database.
   - Privileges: revoked from anon/authenticated, granted to service_role only.
*/

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  replaced_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  sku text NOT NULL UNIQUE,
  price integer NOT NULL CHECK (price >= 0),
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inbound (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS outbound (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inbound_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id uuid NOT NULL REFERENCES inbound(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  quantity integer NOT NULL CHECK (quantity > 0)
);

CREATE TABLE IF NOT EXISTS outbound_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_id uuid NOT NULL REFERENCES outbound(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  quantity integer NOT NULL CHECK (quantity > 0)
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens (token_hash);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_inbound_items_voucher ON inbound_items (voucher_id);
CREATE INDEX IF NOT EXISTS idx_outbound_items_voucher ON outbound_items (voucher_id);
CREATE INDEX IF NOT EXISTS idx_inbound_items_product ON inbound_items (product_id);
CREATE INDEX IF NOT EXISTS idx_outbound_items_product ON outbound_items (product_id);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inbound ENABLE ROW LEVEL SECURITY;
ALTER TABLE outbound ENABLE ROW LEVEL SECURITY;
ALTER TABLE inbound_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE outbound_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON users, refresh_tokens, products, inbound, outbound, inbound_items, outbound_items FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON users, refresh_tokens, products, inbound, outbound, inbound_items, outbound_items TO service_role;
