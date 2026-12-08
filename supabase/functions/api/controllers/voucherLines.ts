import { ApiError } from "../http.ts";
import { getProduct, type ProductRow } from "../models/products.ts";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface VoucherLineInput {
  productId: string;
  quantity: number;
}

// Kiểm tra mảng dòng { productId, quantity } cho phiếu nhập/xuất:
// - không rỗng, productId là uuid, quantity là số nguyên > 0;
// - cộng gộp các dòng trùng sản phẩm trước khi kiểm tra;
// - sản phẩm phải tồn tại (404 nếu không).
export async function requireVoucherLines(
  body: Record<string, unknown>,
  findProduct: (productId: string) => Promise<ProductRow | null>,
): Promise<VoucherLineInput[]> {
  const raw = body.items;
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new ApiError(400, "Danh sách dòng hàng không được rỗng.");
  }

  const merged = new Map<string, number>();
  for (const entry of raw) {
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) {
      throw new ApiError(400, "Dữ liệu dòng hàng không hợp lệ.");
    }
    const line = entry as Record<string, unknown>;
    const productId = line.productId;
    if (typeof productId !== "string" || !UUID_RE.test(productId)) {
      throw new ApiError(400, "productId không hợp lệ.");
    }
    const quantity = line.quantity;
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      throw new ApiError(400, "Số lượng phải là số nguyên lớn hơn 0.");
    }
    merged.set(productId, (merged.get(productId) ?? 0) + quantity);
  }

  const items: VoucherLineInput[] = [];
  for (const [productId, quantity] of merged) {
    const product = await findProduct(productId);
    if (!product) throw new ApiError(404, "Không tìm thấy sản phẩm.");
    items.push({ productId, quantity });
  }
  return items;
}
