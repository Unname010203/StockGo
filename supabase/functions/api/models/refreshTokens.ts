import { db } from "../db.ts";
import { ApiError } from "../http.ts";

export interface RefreshTokenRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  revoked_at: string | null;
  replaced_by: string | null;
}

export async function insertRefreshToken(
  userId: string,
  tokenHash: string,
  expiresAt: Date,
): Promise<void> {
  const { error } = await db().from("refresh_tokens").insert({
    user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt.toISOString(),
  });
  if (error) throw new ApiError(500, "Không tạo được phiên đăng nhập.");
}

export async function findRefreshTokenByHash(hash: string): Promise<RefreshTokenRow | null> {
  const { data, error } = await db()
    .from("refresh_tokens")
    .select("id, user_id, token_hash, expires_at, revoked_at, replaced_by")
    .eq("token_hash", hash)
    .maybeSingle();
  if (error) throw new ApiError(500, "Không truy cập được cơ sở dữ liệu.");
  return data;
}

export async function revokeRefreshToken(id: string, replacedBy: string | null): Promise<void> {
  const { error } = await db()
    .from("refresh_tokens")
    .update({ revoked_at: new Date().toISOString(), replaced_by: replacedBy })
    .eq("id", id)
    .is("revoked_at", null);
  if (error) throw new ApiError(500, "Không thu hồi được phiên đăng nhập.");
}

// Phát hiện dùng lại token đã vô hiệu: thu hồi toàn bộ phiên của người dùng.
export async function revokeAllUserTokens(userId: string): Promise<void> {
  const { error } = await db()
    .from("refresh_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("revoked_at", null);
  if (error) throw new ApiError(500, "Không thu hồi được các phiên đăng nhập.");
}
