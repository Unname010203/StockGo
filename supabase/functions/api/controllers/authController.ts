import { ApiError, jsonResponse } from "../http.ts";
import { requireAuth } from "../middleware/verifyJwt.ts";
import {
  parseJson,
  requireEmail,
  requirePassword,
  requireString,
} from "../middleware/validate.ts";
import {
  createUser,
  findUserByEmail,
  getUserById,
  toSafeUser,
} from "../models/users.ts";
import {
  findRefreshTokenByHash,
  insertRefreshToken,
  revokeAllUserTokens,
  revokeRefreshToken,
} from "../models/refreshTokens.ts";
import {
  generateRefreshToken,
  sha256Hex,
  signAccessToken,
  refreshTokenTtlDays,
} from "../auth/tokens.ts";
import {
  buildRefreshCookie,
  clearRefreshCookie,
  cookieMaxAge,
  readRefreshCookie,
} from "../auth/cookies.ts";
import bcrypt from "npm:bcryptjs@2.4.3";

async function issueSession(
  req: Request,
  userId: string,
): Promise<ResponseInit & { setCookies: string[] }> {
  const accessToken = await signAccessToken(userId);
  const refreshToken = generateRefreshToken();
  const tokenHash = await sha256Hex(refreshToken);
  const expiresAt = new Date(Date.now() + refreshTokenTtlDays() * 24 * 60 * 60 * 1000);
  await insertRefreshToken(userId, tokenHash, expiresAt);
  return {
    setCookies: [buildRefreshCookie(refreshToken, cookieMaxAge())],
  };
}

// POST /auth/register — email, mật khẩu (>= 8 ký tự), tên hiển thị.
export async function register(req: Request): Promise<Response> {
  const body = await parseJson(req);
  const email = requireEmail(body.email);
  const password = requirePassword(body.password);
  const displayName = requireString(body.displayName, "Tên hiển thị");

  const existing = await findUserByEmail(email);
  if (existing) throw new ApiError(409, "Email đã tồn tại.");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await createUser(email, passwordHash, displayName);
  return jsonResponse(req, { user: toSafeUser(user) }, 201);
}

// POST /auth/login — trả access token trong body, refresh token vào cookie httpOnly.
export async function login(req: Request): Promise<Response> {
  const body = await parseJson(req);
  const email = requireEmail(body.email);
  const password = requirePassword(body.password);

  const user = await findUserByEmail(email);
  // Thông báo lỗi chung để không lộ email nào tồn tại.
  if (!user) throw new ApiError(401, "Email hoặc mật khẩu không đúng.");
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) throw new ApiError(401, "Email hoặc mật khẩu không đúng.");

  const { setCookies } = await issueSession(req, user.id);
  const accessToken = await signAccessToken(user.id);
  return jsonResponse(req, { accessToken, user: toSafeUser(user) }, 200, setCookies);
}

// POST /auth/refresh — xoay vòng refresh token, phát hiện dùng lại.
export async function refresh(req: Request): Promise<Response> {
  const presented = readRefreshCookie(req);
  if (!presented) throw new ApiError(401, "Không tìm thấy refresh token.");

  const tokenHash = await sha256Hex(presented);
  const stored = await findRefreshTokenByHash(tokenHash);
  if (!stored) throw new ApiError(401, "Refresh token không hợp lệ.");

  if (stored.revoked_at) {
    // Dùng lại token đã vô hiệu → thu hồi toàn bộ phiên của người dùng này.
    await revokeAllUserTokens(stored.user_id);
    throw new ApiError(401, "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.");
  }

  if (new Date(stored.expires_at).getTime() < Date.now()) {
    await revokeRefreshToken(stored.id, null);
    throw new ApiError(401, "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }

  // Xoay vòng: vô hiệu token cũ, cấp token mới thay thế.
  const newRefreshToken = generateRefreshToken();
  const newHash = await sha256Hex(newRefreshToken);
  const expiresAt = new Date(Date.now() + refreshTokenTtlDays() * 24 * 60 * 60 * 1000);
  await insertRefreshToken(stored.user_id, newHash, expiresAt);
  await revokeRefreshToken(stored.id, null); // revoked_at đánh dấu vô hiệu; replaced_by ghi ở token mới

  const accessToken = await signAccessToken(stored.user_id);
  const user = await getUserById(stored.user_id);
  if (!user) throw new ApiError(401, "Tài khoản không tồn tại nữa.");

  return jsonResponse(
    req,
    { accessToken, user: toSafeUser(user) },
    200,
    [buildRefreshCookie(newRefreshToken, cookieMaxAge())],
  );
}

// POST /auth/logout — thu hồi refresh token trong DB, xóa cookie.
export async function logout(req: Request): Promise<Response> {
  const presented = readRefreshCookie(req);
  if (presented) {
    const tokenHash = await sha256Hex(presented);
    const stored = await findRefreshTokenByHash(tokenHash);
    if (stored && !stored.revoked_at) {
      await revokeRefreshToken(stored.id, null);
    }
  }
  return jsonResponse(req, { ok: true }, 200, [clearRefreshCookie()]);
}

// GET /auth/me — thông tin an toàn của người dùng đang đăng nhập.
export async function me(req: Request): Promise<Response> {
  const userId = await requireAuth(req);
  const user = await getUserById(userId);
  if (!user) throw new ApiError(401, "Tài khoản không tồn tại nữa.");
  return jsonResponse(req, { user: toSafeUser(user) }, 200);
}
