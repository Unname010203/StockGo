import { ApiError } from "../http.ts";

// Access token: JWT chỉ chứa id người dùng, ký bằng khóa bí mật riêng.
// Refresh token: chuỗi ngẫu nhiên đủ dài, băm SHA-256 trước khi lưu DB.
//
// Khóa ký token: ưu tiên biến môi trường ACCESS_TOKEN_SECRET /
// REFRESH_TOKEN_SECRET nếu được cấu hình. Khi biến chưa đặt (nền tảng không
// cho phép thêm secrets tùy chỉnh), suy ra 2 khóa KHÁC NHAU, ổn định bằng
// HMAC-SHA256 từ khóa nội bộ sẵn có của nền tảng (SUPABASE_SECRET_KEYS /
// SUPABASE_SERVICE_ROLE_KEY), với nhãn mục đích khác nhau để 2 khóa không bao
// giờ trùng nhau. Khóa gốc không bao giờ được ghi ra log hay trả về client.
const encoder = new TextEncoder();

async function hmacHex(baseKey: string, label: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(baseKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(label));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function platformBaseKey(): string {
  // Khóa nội bộ do nền tảng cấp, chỉ tồn tại trong môi trường chạy Edge Function,
  // không nằm trong code, không trả ra client.
  const multi = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (multi && multi.length >= 32) return multi;
  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (serviceRole && serviceRole.length >= 32) return serviceRole;
  throw new Error("Thiếu khóa nội bộ của nền tảng để suy ra khóa ký token.");
}

async function getSecret(envName: string, deriveLabel: string): Promise<Uint8Array> {
  const configured = Deno.env.get(envName);
  if (configured && configured.length >= 16) return encoder.encode(configured);
  // Phương án dự phòng (đã được người dùng duyệt): suy ra khóa từ khóa nội bộ.
  const derived = await hmacHex(platformBaseKey(), `stockgo:${deriveLabel}`);
  return encoder.encode(derived);
}

export function accessTokenTtlMinutes(): number {
  return Number(Deno.env.get("ACCESS_TOKEN_TTL_MINUTES") ?? 15);
}

export function refreshTokenTtlDays(): number {
  return Number(Deno.env.get("REFRESH_TOKEN_TTL_DAYS") ?? 7);
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(input: string): Uint8Array {
  const pad = input.length % 4 === 0 ? "" : "=".repeat(4 - (input.length % 4));
  const binary = atob(input.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function hmacSign(keyBytes: Uint8Array, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes as unknown as ArrayBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return base64UrlEncode(new Uint8Array(sig));
}

// Hỗ trợ thuật toán HS256: header.payload, chữ ký HMAC-SHA256.
// Đủ cho JWT id người dùng, không kéo thêm thư viện ngoài.

export async function signAccessToken(userId: string): Promise<string> {
  const header = base64UrlEncode(encoder.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const now = Math.floor(Date.now() / 1000);
  const payload = base64UrlEncode(
    encoder.encode(
      JSON.stringify({ sub: userId, iat: now, exp: now + accessTokenTtlMinutes() * 60 }),
    ),
  );
  const signature = await hmacSign(
    await getSecret("ACCESS_TOKEN_SECRET", "access-token"),
    `${header}.${payload}`,
  );
  return `${header}.${payload}.${signature}`;
}

export async function verifyAccessToken(token: string): Promise<string | null> {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expected = await hmacSign(
    await getSecret("ACCESS_TOKEN_SECRET", "access-token"),
    `${header}.${payload}`,
  );
  if (!timingSafeEqual(signature, expected)) return null;
  let claims: { sub?: unknown; exp?: number };
  try {
    claims = JSON.parse(new TextDecoder().decode(base64UrlDecode(payload)));
  } catch {
    return null;
  }
  if (typeof claims.sub !== "string") return null;
  if (typeof claims.exp !== "number" || claims.exp * 1000 < Date.now()) return null;
  return claims.sub;
}

// Refresh token: 32 byte ngẫu nhiên, đủ dài, không đoán được.
export function generateRefreshToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return base64UrlEncode(bytes);
}

// Băm SHA-256 cho refresh token trước khi lưu DB (theo yêu cầu: không dùng bcrypt cho token).
export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function throwIfSecretsMissing(): void {
  platformBaseKey();
}

export const AuthError = ApiError;
