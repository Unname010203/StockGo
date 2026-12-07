import { ApiError } from "../http.ts";
import { requireString, requireEmail } from "./validate.ts";

// Kiểm tra giá/số lượng: số nguyên >= 0.
export function requireNonNegativeInteger(value: unknown, field: string): number {
  const n = typeof value === "string" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0) {
    throw new ApiError(400, `Trường "${field}" phải là số nguyên không âm.`);
  }
  return n;
}

export function requireSku(value: unknown): string {
  const sku = requireString(value, "SKU");
  if (sku.length > 100) throw new ApiError(400, "SKU tối đa 100 ký tự.");
  return sku;
}

export { requireString, requireEmail };
