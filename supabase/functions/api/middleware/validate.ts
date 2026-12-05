import { ApiError } from "../http.ts";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function parseJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      throw new Error("not an object");
    }
    return body as Record<string, unknown>;
  } catch {
    throw new ApiError(400, "Dữ liệu gửi lên không hợp lệ.");
  }
}

export function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ApiError(400, `Trường "${field}" là bắt buộc.`);
  }
  return value.trim();
}

export function requireEmail(value: unknown): string {
  const email = requireString(value, "email").toLowerCase();
  if (!EMAIL_RE.test(email)) {
    throw new ApiError(400, "Email không đúng định dạng.");
  }
  return email;
}

export function requirePassword(value: unknown): string {
  if (typeof value !== "string" || value.length < 8) {
    throw new ApiError(400, "Mật khẩu phải có ít nhất 8 ký tự.");
  }
  return value;
}
