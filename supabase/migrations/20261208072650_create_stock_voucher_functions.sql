/*
# StockGo - Atomic voucher creation functions (inbound / outbound)

1. Plain-English summary
   Adds two PL/pgSQL functions that create a stock voucher (inbound or
   outbound) together with its line items and update product stock in a
   single atomic transaction. The Edge Function `api` calls them through
   PostgREST `rpc` because PostgREST has no multi-statement transactions.

2. New Functions
   - `create_inbound_voucher(p_items jsonb)`: creates one `inbound` voucher
     plus `inbound_items` rows and INCREASES `products.quantity`.
   - `create_outbound_voucher(p_items jsonb)`: creates one `outbound` voucher
     plus `outbound_items` rows and DECREASES `products.quantity`; raises an
     error when any product lacks stock.
   - Both accept an array of `{ "productId": uuid, "quantity": int }` objects
     (already merged per product by the caller), lock each product row with
     `SELECT ... FOR UPDATE` before checking stock, and return the created
     voucher id. Any failure rolls back the whole voucher.

3. Modified Tables
   - None. No schema or data changes.

4. Security
   - Functions run as invoker; the `api` Edge Function uses the service role.
     RLS on all tables stays enabled with no policies, unchanged from the
     initial migration.
   - EXECUTE revoked from PUBLIC/anon/authenticated, granted to service_role.
*/

CREATE OR REPLACE FUNCTION create_inbound_voucher(p_items jsonb)
RETURNS uuid
LANGUAGE plpgsql
AS $$
DECLARE
  v_voucher_id uuid;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Danh sách dòng hàng không được rỗng.';
  END IF;

  INSERT INTO inbound (id) VALUES (gen_random_uuid()) RETURNING id INTO v_voucher_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item ->> 'productId')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;

    IF v_product_id IS NULL THEN
      RAISE EXCEPTION 'Không tìm thấy sản phẩm.';
    END IF;

    PERFORM 1 FROM products WHERE id = v_product_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Không tìm thấy sản phẩm.';
    END IF;

    INSERT INTO inbound_items (voucher_id, product_id, quantity)
    VALUES (v_voucher_id, v_product_id, v_quantity);

    UPDATE products
    SET quantity = quantity + v_quantity
    WHERE id = v_product_id;
  END LOOP;

  RETURN v_voucher_id;
END;
$$;

CREATE OR REPLACE FUNCTION create_outbound_voucher(p_items jsonb)
RETURNS uuid
LANGUAGE plpgsql
AS $$
DECLARE
  v_voucher_id uuid;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_current integer;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Danh sách dòng hàng không được rỗng.';
  END IF;

  INSERT INTO outbound (id) VALUES (gen_random_uuid()) RETURNING id INTO v_voucher_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item ->> 'productId')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;

    IF v_product_id IS NULL THEN
      RAISE EXCEPTION 'Không tìm thấy sản phẩm.';
    END IF;

    SELECT quantity INTO v_current FROM products WHERE id = v_product_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Không tìm thấy sản phẩm.';
    END IF;

    IF v_current < v_quantity THEN
      RAISE EXCEPTION 'Sản phẩm % không đủ tồn kho (còn %, cần %).', v_product_id, v_current, v_quantity;
    END IF;

    INSERT INTO outbound_items (voucher_id, product_id, quantity)
    VALUES (v_voucher_id, v_product_id, v_quantity);

    UPDATE products
    SET quantity = quantity - v_quantity
    WHERE id = v_product_id;
  END LOOP;

  RETURN v_voucher_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION create_inbound_voucher(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION create_outbound_voucher(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION create_inbound_voucher(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION create_outbound_voucher(jsonb) TO service_role;
