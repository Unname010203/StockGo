import { jsonResponse } from "../http.ts";
import { requireAuth } from "../middleware/verifyJwt.ts";
import { parseJson } from "../middleware/validate.ts";
import {
  listInboundVouchers,
  createInboundVoucher,
} from "../models/inbound.ts";
import { getProduct } from "../models/products.ts";
import { requireVoucherLines } from "./voucherLines.ts";

// GET /inbound — danh sách phiếu nhập kèm dòng chi tiết (sản phẩm + số lượng).
export async function index(req: Request): Promise<Response> {
  await requireAuth(req);
  const vouchers = await listInboundVouchers();
  return jsonResponse(req, { vouchers }, 200);
}

// POST /inbound — tạo phiếu nhập: phiếu + dòng + tăng tồn (nguyên tử).
export async function create(req: Request): Promise<Response> {
  await requireAuth(req);
  const body = await parseJson(req);
  const items = await requireVoucherLines(body, (productId) => getProduct(productId));
  const voucherId = await createInboundVoucher(items);
  return jsonResponse(req, { voucher: { id: voucherId, items } }, 201);
}
