import { ApiError } from "../http.ts";
import { handleAuthRoutes } from "./auth.ts";
import { handleProductRoutes } from "./products.ts";
import { handleInboundRoutes } from "./inbound.ts";
import { handleOutboundRoutes } from "./outbound.ts";
import { handleStatsRoutes } from "./stats.ts";

// Bộ định tuyến tổng của API. Các nhóm nghiệp vụ khác (inbound, outbound,
// stats) sẽ được thêm vào trong các giai đoạn kế tiếp.
export async function route(req: Request, path: string): Promise<Response> {
  if (path.startsWith("/auth")) return handleAuthRoutes(req, path);
  if (path === "/products" || path.startsWith("/products/")) {
    return handleProductRoutes(req, path);
  }
  if (path === "/inbound") return handleInboundRoutes(req, path);
  if (path === "/outbound") return handleOutboundRoutes(req, path);
  if (path === "/stats") return handleStatsRoutes(req, path);

  throw new ApiError(404, "Đường dẫn không tồn tại.");
}
