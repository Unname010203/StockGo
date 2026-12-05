import { ApiError } from "../http.ts";
import { verifyAccessToken } from "../auth/tokens.ts";

// Mọi API nghiệp vụ gọi hàm này trước khi chạm dữ liệu.
// Trả về id người dùng trong payload của access token.
export async function requireAuth(req: Request): Promise<string> {
  const header = req.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) {
    throw new ApiError(401, "Chưa xác thực. Vui lòng đăng nhập.");
  }
  const userId = await verifyAccessToken(token);
  if (!userId) {
    throw new ApiError(401, "Access token không hợp lệ hoặc đã hết hạn.");
  }
  return userId;
}
