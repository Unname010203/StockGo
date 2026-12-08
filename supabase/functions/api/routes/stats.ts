import { ApiError } from "../http.ts";
import * as stats from "../controllers/statsController.ts";

// Định tuyến route thống kê: /stats.
export async function handleStatsRoutes(req: Request, path: string): Promise<Response> {
  if (req.method === "GET" && path === "/stats") return stats.index(req);
  throw new ApiError(404, "Đường dẫn không tồn tại.");
}
