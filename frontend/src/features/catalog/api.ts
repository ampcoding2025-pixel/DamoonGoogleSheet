/** Same-origin `/api` by default (Next rewrites → Express). Override with absolute URL if needed. */
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "/api").replace(/\/$/, "");

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const j = await res.json();
      msg = j.error || msg;
    } catch {
      /* ignore */
    }
    throw new Error(msg || `HTTP ${res.status}`);
  }
  if (res.status === 204) return null as T;
  return res.json() as Promise<T>;
}

export const catalogApi = {
  base: API_BASE,
  health: () => request<{ ok: boolean }>("GET", "/health"),
  getCatalog: () => request<import("./types").Catalog>("GET", "/catalog"),
  getStats: () => request<import("./types").AdminStats>("GET", "/stats"),

  upsertCategory: (body: Record<string, unknown>) =>
    body.id
      ? request("PUT", `/categories/${body.id}`, body)
      : request("POST", "/categories", body),
  deleteCategory: (id: string) => request("DELETE", `/categories/${id}`),
  setCategoryMeta: (id: string, meta: Record<string, unknown>) =>
    request("PATCH", `/categories/${id}/meta`, meta),

  upsertTreeNode: (categoryId: string, pathIds: string[], node: Record<string, unknown>) =>
    request("POST", `/categories/${categoryId}/tree`, { pathIds, node }),
  deleteTreeNode: (categoryId: string, pathIds: string[], nodeId: string) => {
    const q = pathIds.length ? `?path=${encodeURIComponent(pathIds.join(","))}` : "";
    return request("DELETE", `/categories/${categoryId}/tree/${nodeId}${q}`);
  },

  upsertFamily: (categoryId: string, body: Record<string, unknown>) =>
    request("POST", `/categories/${categoryId}/families`, body),
  deleteFamily: (categoryId: string, familyId: string) =>
    request("DELETE", `/categories/${categoryId}/families/${familyId}`),

  upsertProduct: (sheetId: string, body: Record<string, unknown>) =>
    request("POST", `/sheets/${encodeURIComponent(sheetId)}/products`, body),
  deleteProduct: (sheetId: string, code: string) =>
    request("DELETE", `/sheets/${encodeURIComponent(sheetId)}/products/${encodeURIComponent(code)}`),

  upsertSupplier: (body: Record<string, unknown>) => request("POST", "/suppliers", body),
  deleteSupplier: (id: string) => request("DELETE", `/suppliers/${id}`),
  upsertBrand: (body: Record<string, unknown>) => request("POST", "/brands", body),
  deleteBrand: (id: string) => request("DELETE", `/brands/${id}`),
  upsertUnit: (body: Record<string, unknown>) => request("POST", "/units", body),
  deleteUnit: (id: string) => request("DELETE", `/units/${id}`),
  upsertPaymentTerm: (body: Record<string, unknown>) => request("POST", "/payment-terms", body),
  deletePaymentTerm: (id: string) => request("DELETE", `/payment-terms/${id}`),
  upsertProductType: (body: Record<string, unknown>) => request("POST", "/product-types", body),
  deleteProductType: (id: string) => request("DELETE", `/product-types/${id}`),
};
