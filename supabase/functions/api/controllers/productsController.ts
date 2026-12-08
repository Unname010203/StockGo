import { ApiError, jsonResponse } from "../http.ts";
import { requireAuth } from "../middleware/verifyJwt.ts";
import { parseJson } from "../middleware/validate.ts";
import {
  requireString,
  requireSku,
  requireNonNegativeInteger,
} from "../middleware/validateProduct.ts";
import {
  listProducts,
  getProduct,
  findProductBySku,
  createProduct,
  updateProduct,
  deleteProduct,
  countProductVouchers,
  type ProductRow,
} from "../models/products.ts";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function requireId(id: string): string {
  if (!UUID_RE.test(id)) throw new ApiError(404, "Không tìm thấy sản phẩm.");
  return id;
}

function safeProduct(p: ProductRow) {
  return {
    id: p.id,
    name: p.name,
    sku: p.sku,
    price: p.price,
    quantity: p.quantity,
    createdAt: p.created_at,
  };
}

async function validateProductBody(req: Request, currentId?: string) {
  const body = await parseJson(req);
  const name = requireString(body.name, "Tên sản phẩm");
  const sku = requireSku(body.sku);
  const price = requireNonNegativeInteger(body.price, "Giá");
  const quantity = requireNonNegativeInteger(
    body.quantity === undefined ? 0 : body.quantity,
    "Số lượng tồn",
  );

  const dup = await findProductBySku(sku);
  if (dup && dup.id !== currentId) throw new ApiError(409, "SKU đã tồn tại.");

  return { name, sku, price, quantity };
}

// GET /products?search=... — một ô tìm kiếm theo tên HOẶC SKU.
export async function index(req: Request): Promise<Response> {
  await requireAuth(req);
  const url = new URL(req.url);
  const search = url.searchParams.get("search") ?? url.searchParams.get("q");
  const products = await listProducts(search);
  return jsonResponse(req, { products: products.map(safeProduct) }, 200);
}

// GET /products/:id
export async function show(req: Request, id: string): Promise<Response> {
  await requireAuth(req);
  const product = await getProduct(requireId(id));
  if (!product) throw new ApiError(404, "Không tìm thấy sản phẩm.");
  return jsonResponse(req, { product: safeProduct(product) }, 200);
}

// POST /products
export async function create(req: Request): Promise<Response> {
  await requireAuth(req);
  const input = await validateProductBody(req);
  const product = await createProduct(input);
  return jsonResponse(req, { product: safeProduct(product) }, 201);
}

// DELETE /products/:id — 404 nếu không có; chặn xóa khi đã có phiếu nhập/xuất (P12).
export async function destroy(req: Request, id: string): Promise<Response> {
  await requireAuth(req);
  const productId = requireId(id);
  const existing = await getProduct(productId);
  if (!existing) throw new ApiError(404, "Không tìm thấy sản phẩm.");

  const vouchers = await countProductVouchers(productId);
  if (vouchers.inbound > 0 || vouchers.outbound > 0) {
    throw new ApiError(
      409,
      "Không thể xóa sản phẩm vì đã có phiếu nhập hoặc xuất kho liên quan.",
    );
  }

  const deleted = await deleteProduct(productId);
  if (!deleted) throw new ApiError(404, "Không tìm thấy sản phẩm.");
  return jsonResponse(req, { ok: true }, 200);
}

// PUT /products/:id
export async function update(req: Request, id: string): Promise<Response> {
  await requireAuth(req);
  const productId = requireId(id);
  const existing = await getProduct(productId);
  if (!existing) throw new ApiError(404, "Không tìm thấy sản phẩm.");
  const input = await validateProductBody(req, productId);
  const product = await updateProduct(productId, input);
  if (!product) throw new ApiError(404, "Không tìm thấy sản phẩm.");
  return jsonResponse(req, { product: safeProduct(product) }, 200);
}
