import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.57.4";

let client: SupabaseClient | null = null;

// Dùng service role: RLS không có chính sách nào cho Data API, mọi truy cập
// nghiệp vụ phải đi qua hàm này sau khi middleware đã xác thực access token.
export function db(): SupabaseClient {
  if (!client) {
    const url = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceRoleKey) {
      throw new Error("Thiếu biến môi trường SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY.");
    }
    client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}
