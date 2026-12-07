// CORS phản hồi đúng các origin có trong biến môi trường CORS_ORIGIN
// (phân tách bởi dấu phẩy), không bao giờ dùng ký tự đại diện "*".
// Khi CORS_ORIGIN chưa cấu hình, không trả header Allow-Origin → CORS bị từ chối.
export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin");
  const configured = (Deno.env.get("CORS_ORIGIN") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const allow = origin && configured.includes(origin) ? origin : null;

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
