// CORS phải cho phép credentials (cookie refresh token) nên origin được phản
// hồi cụ thể từng request, không bao giờ dùng ký tự đại diện "*".
// Danh sách origin cho phép lấy từ biến môi trường CORS_ORIGIN (phân tách bởi dấu phẩy).
// Khi CORS_ORIGIN chưa cấu hình (môi trường phát triển), origin của request
// được phản hồi lại nguyên văn để trang phát triển chạy được.
export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin");
  const configured = (Deno.env.get("CORS_ORIGIN") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  let allow: string | null = null;
  if (origin) {
    if (configured.includes(origin)) allow = origin;
    else if (configured.length === 0) allow = origin;
  } else if (configured.length > 0) {
    allow = configured[0];
  }

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
  if (allow) headers["Access-Control-Allow-Origin"] = allow;
  return headers;
}

export function corsPreflight(req: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(req) });
}
