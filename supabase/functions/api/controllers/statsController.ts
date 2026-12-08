import { jsonResponse } from "../http.ts";
import { requireAuth } from "../middleware/verifyJwt.ts";
import { getStats } from "../models/stats.ts";

// GET /stats — tổng số sản phẩm và tổng số lượng tồn kho.
export async function index(req: Request): Promise<Response> {
  await requireAuth(req);
  const stats = await getStats();
  return jsonResponse(req, stats, 200);
}
