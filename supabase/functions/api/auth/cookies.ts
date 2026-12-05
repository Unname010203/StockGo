import { refreshTokenTtlDays } from "./tokens.ts";

// Cookie refresh token: httpOnly (JS không đọc được), Secure, SameSite=None
// (frontend và API khác origin nên bắt buộc None), Path giới hạn đúng hai
// đường dẫn dùng token theo thiết kế.
export const REFRESH_COOKIE_PATH = "/auth/refresh";

export function buildRefreshCookie(token: string, maxAgeSeconds: number): string {
  return [
    `refresh_token=${token}`,
    "Path=/auth/refresh",
    "HttpOnly",
    "Secure",
    "SameSite=None",
    `Max-Age=${maxAgeSeconds}`,
  ].join("; ");
}

export function clearRefreshCookie(): string {
  return [
    "refresh_token=",
    "Path=/auth/refresh",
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
