import { ApiError } from "../http.ts";
import * as outbound from "../controllers/outboundController.ts";

// Định tuyến các route outbound.
export async function handleOutboundRoutes(req: Request, path: string): Promise<Response> {
  if (req.method === "GET" && path === "/outbound") {
    return outbound.index(req);
  }
  if (req.method === "POST" && path === "/outbound") {
    return outbound.create(req);
  }

  throw new ApiError(404, "Đường dẫn không tồn tại.");
}
