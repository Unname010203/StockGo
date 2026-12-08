import { db } from "../db.ts";
import { ApiError } from "../http.ts";

export interface StatsRow {
  totalProducts: number;
  totalQuantity: number;
}

export async function getStats(): Promise<StatsRow> {
  const [countRes, rowsRes] = await Promise.all([
    db().from("products").select("id", { count: "exact", head: true }),
    db().from("products").select("quantity"),
  ]);
  if (countRes.error) throw new ApiError(500, "Không lấy được số liệu thống kê.");
  if (rowsRes.error) throw new ApiError(500, "Không lấy được số liệu thống kê.");
  const totalQuantity = (rowsRes.data ?? []).reduce((sum, r) => sum + (r.quantity ?? 0), 0);
  return { totalProducts: countRes.count ?? 0, totalQuantity };
}
