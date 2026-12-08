import { ApiError } from "../http.ts";
import * as products from "../controllers/productsController.ts";

const PRODUCT_ID_RE = /^\/products\/([0-9a-f-]{36})$/i;

// Định tuyến các route products.
export async function handleProductRoutes(req: Request, path: string): Promise<Response> {
  const { pathname, searchParams } = new URL(
    (req as Request & { url: string }).url,
  );
  void searchParams;

  if (req.method === "GET" && path === "/products") {
    return products.index(req);
  }
  if (req.method === "POST" && path === "/products") {
    return products.create(req);
  }
  const match = pathname.endsWith("/") ? path : path;
  const idMatch = match.match(PRODUCT_ID_RE);
  if (idMatch) {
    const id = idMatch[1];
    if (req.method === "GET") return products.show(req, id);
    if (req.method === "PUT") return products.update(req, id);
    if (req.method === "DELETE") return products.destroy(req, id);
  }

  throw new ApiError(404, "Đường dẫn không tồn tại.");
}
