import { db } from "../db.ts";
import { ApiError } from "../http.ts";

export interface VoucherItemRow {
  product_id: string;
  quantity: number;
}

export interface VoucherRow {
  id: string;
  created_at: string;
  items: VoucherItemRow[];
}

// Danh sách phiếu nhập kèm các dòng chi tiết (sản phẩm + số lượng).
export async function listInboundVouchers(): Promise<VoucherRow[]> {
  const [voucherRes, itemRes] = await Promise.all([
    db().from("inbound").select("id, created_at").order("created_at"),
    db().from("inbound_items").select("voucher_id, product_id, quantity"),
  ]);
  if (voucherRes.error) throw new ApiError(500, "Không lấy được danh sách phiếu nhập.");
  if (itemRes.error) throw new ApiError(500, "Không lấy được dòng chi tiết phiếu nhập.");

  const itemsByVoucher = new Map<string, VoucherItemRow[]>();
  for (const item of itemRes.data ?? []) {
    const list = itemsByVoucher.get(item.voucher_id) ?? [];
    list.push({ product_id: item.product_id, quantity: item.quantity });
    itemsByVoucher.set(item.voucher_id, list);
  }
  return (voucherRes.data ?? []).map((v) => ({
    id: v.id,
    created_at: v.created_at,
    items: itemsByVoucher.get(v.id) ?? [],
  }));
}

// Tạo phiếu nhập nguyên tử qua rpc; hàm plpgsql tự khóa dòng sản phẩm.
export async function createInboundVoucher(items: { productId: string; quantity: number }[]): Promise<string> {
  const { data, error } = await db().rpc("create_inbound_voucher", {
    p_items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
  });
  if (error) throw mapVoucherError(error);
  return data as string;
}

export function mapVoucherError(error: { message: string; code?: string }): ApiError {
  if (error.code === "P0002" || /không tìm thấy sản phẩm/i.test(error.message)) {
    return new ApiError(404, "Không tìm thấy sản phẩm.");
  }
  if (/không đủ tồn kho/i.test(error.message)) {
    return new ApiError(409, error.message);
  }
  return new ApiError(500, "Không tạo được phiếu.");
}
