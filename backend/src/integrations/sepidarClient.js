/**
 * Sepidar WooCommerce / V2 HTTP client
 * Auth headers (required on every request):
 *   Content-Type: application/json
 *   Token: <company token>
 *   password: <company password>
 *
 * Endpoints:
 *   A) GET /Woo/FindItemInventory  — stock by warehouse
 *   B) GET /V2/GetInventory        — stock + prices (recommended)
 *   C) GET /Woo/GetItemList        — catalog + qty + fees
 */

function trimSlash(url) {
  return String(url || "").replace(/\/$/, "");
}

export function resolveSepidarConfig(connConfig = {}) {
  const baseUrl = trimSlash(process.env.SEPIDAR_BASE_URL || connConfig.baseUrl || "");
  const token = process.env.SEPIDAR_TOKEN || connConfig.token || "";
  const password = process.env.SEPIDAR_PASSWORD || connConfig.password || "";
  const stockCode = String(
    process.env.SEPIDAR_STOCK_CODE || connConfig.stockCode || "1"
  );
  const pageSize = Number(process.env.SEPIDAR_PAGE_SIZE || connConfig.pageSize || 100);
  const timeoutMs = Number(process.env.SEPIDAR_TIMEOUT_MS || connConfig.timeoutMs || 30000);

  return {
    baseUrl,
    token,
    password,
    stockCode,
    pageSize: Number.isFinite(pageSize) && pageSize > 0 ? pageSize : 100,
    timeoutMs: Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 30000,
  };
}

export function sepidarHeaders({ token, password }) {
  return {
    "Content-Type": "application/json",
    Accept: "application/json",
    Token: token,
    password,
  };
}

async function sepidarGet(cfg, path, params = {}) {
  if (!cfg.baseUrl) throw new Error("SEPIDAR_BASE_URL is not set");
  if (!cfg.token || !cfg.password) {
    throw new Error("SEPIDAR_TOKEN and SEPIDAR_PASSWORD are required");
  }

  const url = new URL(`${cfg.baseUrl}${path}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "") return;
    url.searchParams.set(k, String(v));
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: sepidarHeaders(cfg),
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Sepidar ${path} → HTTP ${res.status}${body ? `: ${body.slice(0, 200)}` : ""}`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } finally {
    clearTimeout(timer);
  }
}

/** Page through an endpoint until an empty page (or short page) is returned. */
export async function fetchAllPages(fetchPage, { pageSize = 100, maxPages = 500 } = {}) {
  const all = [];
  for (let offset = 1; offset <= maxPages; offset++) {
    const page = await fetchPage(offset, pageSize);
    if (!page.length) break;
    all.push(...page);
    if (page.length < pageSize) break;
  }
  return all;
}

/** Option B — recommended: inventory + prices */
export async function getInventory(cfg, { stockCode, itemCode, itemTitle, offset = 1, limit } = {}) {
  return sepidarGet(cfg, "/V2/GetInventory", {
    stockcode: stockCode ?? cfg.stockCode,
    ItemCode: itemCode,
    ItemTitle: itemTitle,
    Offset: offset,
    Limit: limit ?? cfg.pageSize,
  });
}

export async function getAllInventory(cfg, opts = {}) {
  const limit = opts.limit ?? cfg.pageSize;
  return fetchAllPages(
    (offset, pageSize) =>
      getInventory(cfg, { ...opts, offset, limit: pageSize }),
    { pageSize: limit }
  );
}

/** Option A — inventory by warehouse (simpler) */
export async function findItemInventory(cfg, { stockCode, code, title, offset = 1, limit } = {}) {
  return sepidarGet(cfg, "/Woo/FindItemInventory", {
    Stockcode: stockCode ?? cfg.stockCode,
    Code: code,
    Title: title,
    Offset: offset,
    Limit: limit ?? cfg.pageSize,
  });
}

export async function findAllItemInventory(cfg, opts = {}) {
  const limit = opts.limit ?? cfg.pageSize;
  return fetchAllPages(
    (offset, pageSize) => findItemInventory(cfg, { ...opts, offset, limit: pageSize }),
    { pageSize: limit }
  );
}

/** Option C — product list + qty + fees */
export async function getItemList(cfg, { itemCode, offset = 1, limit } = {}) {
  return sepidarGet(cfg, "/Woo/GetItemList", {
    itemcode: itemCode,
    offset,
    limit: limit ?? cfg.pageSize,
  });
}

export async function getAllItemList(cfg, opts = {}) {
  const limit = opts.limit ?? cfg.pageSize;
  return fetchAllPages(
    (offset, pageSize) => getItemList(cfg, { ...opts, offset, limit: pageSize }),
    { pageSize: limit }
  );
}

export async function testConnection(cfg) {
  // Minimal probe: one page from GetInventory
  const rows = await getInventory(cfg, { offset: 1, limit: 1 });
  return { ok: true, sampleCount: rows.length, sample: rows[0] || null };
}
