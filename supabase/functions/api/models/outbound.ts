import { db } from "../db.ts";
import { ApiError } from "../http.ts";
import { mapVoucherError, type VoucherItemRow, type VoucherRow } from "./inbound.ts";

// Danh sách phiếu xuất kèm các dòng chi tiết (sản phẩm + số lượng).
export async function listOutboundVouchers(): Promise<VoucherRow[]> {
  const [voucherRes, itemRes] = await Promise.all([
    db().from("outbound").select("id, created_at").order("created_at"),
    db().from("outbound_items").select("voucher_id, product_id, quantity"),
  ]);
  if (voucherRes.error) throw new ApiError(500, "Không lấy được danh sách phiếu xuất.");
  if (itemRes.error) throw new ApiError(500, "Không lấy được dòng chi tiết phiếu xuất.");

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

// Tạo phiếu xuất nguyên tử qua rpc; hàm plpgsql kiểm tra tồn với FOR UPDATE.
export async function createOutboundVoucher(items: { productId: string; quantity: number }[]): Promise<string> {
  const { data, error } = await db().rpc("create_outbound_voucher", {
    p_items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
  });
  if (error) throw mapVoucherError(error);
  return data as string;
}
