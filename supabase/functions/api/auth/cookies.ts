import { refreshTokenTtlDays } from "./tokens.ts";

// Cookie refresh token: httpOnly (JS không đọc được), Secure, SameSite=None
// (frontend và API khác origin nên bắt buộc None).
// Path phải là tiền tố chung của cả /auth/refresh và /auth/logout trên URL
// thật mà trình duyệt gọi (bao gồm tiền tố /functions/v1/api của gateway),
// nên dùng "/functions/v1/api/auth" — trình duyệt gửi cookie cho cả
// /auth/refresh và /auth/logout, và không gửi cho các đường dẫn khác.
export const REFRESH_COOKIE_PATH = "/functions/v1/api/auth";

export function buildRefreshCookie(token: string, maxAgeSeconds: number): string {
  return [
    `refresh_token=${token}`,
    `Path=${REFRESH_COOKIE_PATH}`,
    "HttpOnly",
    "Secure",
    "SameSite=None",
    `Max-Age=${maxAgeSeconds}`,
  ].join("; ");
}

export function clearRefreshCookie(): string {
  return [
    "refresh_token=",
    `Path=${REFRESH_COOKIE_PATH}`,
    "HttpOnly",
    "Secure",
    "SameSite=None",
    "Max-Age=0",
  ].join("; ");
}

export function readRefreshCookie(req: Request): string | null {
  const header = req.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === "refresh_token" && rest.length > 0) return rest.join("=");
  }
  return null;
}

export function cookieMaxAge(): number {
  return refreshTokenTtlDays() * 24 * 60 * 60;
}
