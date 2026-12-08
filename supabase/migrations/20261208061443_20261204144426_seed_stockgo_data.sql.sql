/*
# StockGo - Seed data

1. Plain-English summary
   Inserts the demo account and 10 sample products, by stable natural keys
   (email / SKU) so re-running or rebuilding does not duplicate rows.

2. Data
   - Demo user: demo@stockgo.com (password hashed with bcrypt, cost 10).
     The hash below was generated locally with bcryptjs; the plain
     password is never stored.
   - 10 sample products with unique SKUs, integer prices (VND) and stock.

3. Security
   - No plaintext password anywhere. Rows go through service_role (RLS bypass
     is intentional and identical to how the api Edge Function writes).
*/

INSERT INTO users (email, password_hash, display_name)
VALUES ('demo@stockgo.com', '$2a$10$kqKnXpcWoylqokQgPksWnul8tW/oNTuB/V7qmLvVkRorn99j6eBWm', 'Demo')
ON CONFLICT (email) DO NOTHING;

INSERT INTO products (name, sku, price, quantity) VALUES
  ('Bút gel Pilot G2 0.5', 'BG-PG2-05', 22000, 120),
  ('Giấy A4 Double A 70gsm', 'GK-A4-DA70', 62000, 340),
  ('Bìa hồ sơ 3 gân', 'BH-3GAN', 9500, 210),
  ('Đánh dấu nền vàng Stabilo Boss', 'DM-STB-YL', 38000, 85),
  ('Băng keo trong 24mm', 'BK-TR-24', 12000, 150),
  ('Ghim bấm sáng' , 'GB-SANG', 15500, 96),
  ('Sổ tay A5 200 trang', 'ST-A5-200', 45000, 60),
  ('Chuột không dây Logitech M185', 'CH-LT-M185', 245000, 25),
  ('Phân loại hồ sơ kẹp giấy', 'PT-SN-KC', 8000, 0),
  ('Kéo nhỏ 5 inch Benfis', 'KN-5-BFS', 27000, 48)
ON CONFLICT (sku) DO NOTHING;
