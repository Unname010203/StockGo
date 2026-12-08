import { jsonResponse } from "../http.ts";
import { requireAuth } from "../middleware/verifyJwt.ts";
import { parseJson } from "../middleware/validate.ts";
import {
  listOutboundVouchers,
  createOutboundVoucher,
} from "../models/outbound.ts";
import { getProduct } from "../models/products.ts";
import { requireVoucherLines } from "./voucherLines.ts";

// GET /outbound — danh sách phiếu xuất kèm dòng chi tiết (sản phẩm + số lượng).
export async function index(req: Request): Promise<Response> {
  await requireAuth(req);
  const vouchers = await listOutboundVouchers();
  return jsonResponse(req, { vouchers }, 200);
}

// POST /outbound — tạo phiếu xuất: phiếu + dòng + giảm tồn (nguyên tử, chặn âm tồn).
export async function create(req: Request): Promise<Response> {
  await requireAuth(req);
  const body = await parseJson(req);
  const items = await requireVoucherLines(body, (productId) => getProduct(productId));
  const voucherId = await createOutboundVoucher(items);
  return jsonResponse(req, { voucher: { id: voucherId, items } }, 201);
}
