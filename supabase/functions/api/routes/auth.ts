import { ApiError, jsonResponse } from "../http.ts";
import * as auth from "../controllers/authController.ts";

// Định tuyến các route xác thực: /auth/login, /auth/register,
// /auth/refresh, /auth/logout, /auth/me (đúng theo bản dự án).
export async function handleAuthRoutes(req: Request, path: string): Promise<Response> {
  if (req.method === "POST" && path === "/auth/login") return auth.login(req);
  if (req.method === "POST" && path === "/auth/register") return auth.register(req);
  if (req.method === "POST" && path === "/auth/refresh") return auth.refresh(req);
  if (req.method === "POST" && path === "/auth/logout") return auth.logout(req);
  if (req.method === "GET" && path === "/auth/me") return auth.me(req);
  throw new ApiError(404, "Đường dẫn không tồn tại.");
}

export { jsonResponse };
