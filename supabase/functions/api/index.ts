import { corsPreflight } from "./cors.ts";
import { ApiError, jsonResponse } from "./http.ts";
import { route } from "./routes/index.ts";

Deno.serve(async (req: Request): Promise<Response> => {
  try {
    if (req.method === "OPTIONS") return corsPreflight(req);

    const url = new URL(req.url);
    // Normalize: the gateway may pass /functions/v1/api/... or /api/...;
    // strip both prefixes so routing always sees /auth/..., /products/...
    let path = url.pathname.replace(/^\/functions\/v1\/api/, "").replace(/^\/api/, "");
    if (!path.startsWith("/")) path = "/" + path;

    return await route(req, path);
  } catch (err) {
    if (err instanceof ApiError) return err.toResponse(req);
    const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.error("[api] unhandled error:", detail);
    return jsonResponse(
      req,
      { error: "Lỗi hệ thống. Vui lòng thử lại sau.", debug: detail },
      500,
    );
  }
});
