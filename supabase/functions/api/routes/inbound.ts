import { ApiError } from "../http.ts";
import * as inbound from "../controllers/inboundController.ts";

// Định tuyến các route inbound.
export async function handleInboundRoutes(req: Request, path: string): Promise<Response> {
  if (req.method === "GET" && path === "/inbound") {
    return inbound.index(req);
  }
  if (req.method === "POST" && path === "/inbound") {
    return inbound.create(req);
  }

  throw new ApiError(404, "Đường dẫn không tồn tại.");
}
