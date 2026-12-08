import { db } from "../db.ts";
import { ApiError } from "../http.ts";

export interface ProductRow {
  id: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  created_at: string;
}

const COLUMNS = "id, name, sku, price, quantity, created_at";

// Tìm kiếm một ô duy nhất theo tên HOẶC SKU (truy vấn tham số hóa qua PostgREST).
export async function listProducts(search: string | null): Promise<ProductRow[]> {
  let query = db().from("products").select(COLUMNS).order("created_at");
  if (search && search.trim()) {
    const term = search.trim();
    // or() với pattern ilike — giá trị được mã hóa an toàn bởi client library.
    const safe = term.replace(/[(),*]/g, " ");
    query = query.or(`name.ilike.%${safe}%,sku.ilike.%${safe}%`);
  }
  const { data, error } = await query;
  if (error) throw new ApiError(500, "Không lấy được danh sách sản phẩm.");
  return data ?? [];
}

export async function getProduct(id: string): Promise<ProductRow | null> {
  const { data, error } = await db().from("products").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new ApiError(500, "Không lấy được sản phẩm.");
  return data;
}

export async function findProductBySku(sku: string): Promise<ProductRow | null> {
  const { data, error } = await db().from("products").select(COLUMNS).eq("sku", sku).maybeSingle();
  if (error) throw new ApiError(500, "Không truy cập được cơ sở dữ liệu.");
  return data;
}

export async function createProduct(input: {
  name: string;
  sku: string;
  price: number;
  quantity: number;
}): Promise<ProductRow> {
  const { data, error } = await db().from("products").insert(input).select(COLUMNS).single();
  if (error) {
    if (error.code === "23505") throw new ApiError(409, "SKU đã tồn tại.");
    throw new ApiError(500, "Không tạo được sản phẩm.");
  }
  return data;
}

// P12: sản phẩm đã có trong phiếu nhập/xuất thì không xóa được.
export async function countProductVouchers(
  id: string,
): Promise<{ inbound: number; outbound: number }> {
  const [inboundRes, outboundRes] = await Promise.all([
    db().from("inbound_items").select("id", { count: "exact", head: true }).eq("product_id", id),
    db().from("outbound_items").select("id", { count: "exact", head: true }).eq("product_id", id),
  ]);
  if (inboundRes.error) throw new ApiError(500, "Không truy cập được cơ sở dữ liệu.");
  if (outboundRes.error) throw new ApiError(500, "Không truy cập được cơ sở dữ liệu.");
  return { inbound: inboundRes.count ?? 0, outbound: outboundRes.count ?? 0 };
}

export async function deleteProduct(id: string): Promise<boolean> {
  const { data, error } = await db().from("products").delete().eq("id", id).select("id").maybeSingle();
  if (error) throw new ApiError(500, "Không xóa được sản phẩm.");
  return data !== null;
}

export async function updateProduct(
  id: string,
  input: { name: string; sku: string; price: number; quantity: number },
): Promise<ProductRow | null> {
  const { data, error } = await db()
    .from("products")
    .update(input)
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  if (error) {
    if (error.code === "23505") throw new ApiError(409, "SKU đã tồn tại.");
    throw new ApiError(500, "Không cập nhật được sản phẩm.");
  }
  return data;
}
