import { db } from "../db.ts";
import { ApiError } from "../http.ts";

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  display_name: string;
  created_at: string;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const { data, error } = await db()
    .from("users")
    .select("id, email, password_hash, display_name, created_at")
    .eq("email", email)
    .maybeSingle();
  if (error) throw new ApiError(500, "Không truy cập được cơ sở dữ liệu.");
  return data;
}

export async function getUserById(id: string): Promise<UserRow | null> {
  const { data, error } = await db()
    .from("users")
    .select("id, email, password_hash, display_name, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new ApiError(500, "Không truy cập được cơ sở dữ liệu.");
  return data;
}

export async function createUser(
  email: string,
  passwordHash: string,
  displayName: string,
): Promise<UserRow> {
  const { data, error } = await db()
    .from("users")
    .insert({ email, password_hash: passwordHash, display_name: displayName })
    .select("id, email, password_hash, display_name, created_at")
    .single();
  if (error) {
    if (error.code === "23505") throw new ApiError(409, "Email đã tồn tại.");
    throw new ApiError(500, "Không tạo được tài khoản. Vui lòng thử lại.");
  }
  return data;
}

// Public fields an API may return about a user (never password_hash).
export function toSafeUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.display_name,
    createdAt: user.created_at,
  };
}
