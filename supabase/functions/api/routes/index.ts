import { ApiError } from "../http.ts";
import { handleAuthRoutes } from "./auth.ts";

// Bộ định tuyến tổng của API. Các nhóm nghiệp vụ khác (products, inbound,
// outbound, stats) sẽ được thêm vào trong các giai đoạn kế tiếp.
export async function route(req: Request, path: string): Promise<Response> {
  if (path.startsWith("/auth")) return handleAuthRoutes(req, path);

  throw new ApiError(404, "Đường dẫn không tồn tại.");
}
