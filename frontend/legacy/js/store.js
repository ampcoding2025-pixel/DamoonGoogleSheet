/**
 * Mutable catalog store — prefers PostgreSQL via /api, falls back to localStorage.
 */
import { PLIST_CATEGORIES, SKU_SHEETS } from "./data.js";
import { seedProductTypes } from "./schema.js";
import { api, apiOnline, fetchCatalog, fetchStats, ping } from "./api.js";

const STORAGE_KEY = "alipoor.catalog.v2";
let useApi = false;

/** Labels aligned with Total_Goods هایرکی columns (+ unlimited deeper levels) */
export const HIERARCHY_LEVEL_LABELS = [
  "دسته اصلی",
  "زیر دسته",
  "گروه محصول",
  "زیر گروه ۲",
  "زیر گروه ۳",
];

export function hierarchyLevelLabel(depth) {
  return HIERARCHY_LEVEL_LABELS[depth] || `سطح ${depth + 1}`;
}

function uid(prefix = "id") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

function emptyTreeNode(partial = {}) {
  return {
    id: partial.id || uid("node"),
    name: partial.name || "",
    code: partial.code || "",
    discount: partial.discount ?? "",
    active: partial.active !== false,
    children: Array.isArray(partial.children) ? partial.children : [],
  };
}

/** Build tree from PLIST families; root meta sits on the category itself */
function ensureCategoryShape(cat) {
  const next = { ...cat };
  if (next.discount == null) next.discount = "";
  if (next.active == null) next.active = true;
  if (!Array.isArray(next.tree)) {
    next.tree = (next.families || []).map((f) => emptyTreeNode({
      id: f.id,
      name: f.title,
      code: f.code,
      discount: f.decreaseD || "",
      active: true,
      children: [],
    }));
  }
  next.families = next.families || [];
  return next;
}

function collectLeaves(nodes, out = []) {
  (nodes || []).forEach((n) => {
    if (!n.children?.length) out.push(n);
    else collectLeaves(n.children, out);
  });
  return out;
}

function syncFamiliesFromTree(cat) {
  const leaves = collectLeaves(cat.tree);
  const byId = Object.fromEntries((cat.families || []).map((f) => [f.id, f]));
  cat.families = leaves.map((leaf) => {
    const prev = byId[leaf.id] || {};
    return {
      id: leaf.id,
      code: leaf.code || prev.code || "",
      title: leaf.name || prev.title || "",
      increaseL: prev.increaseL ?? "",
      decreaseD: leaf.discount !== "" && leaf.discount != null ? leaf.discount : (prev.decreaseD ?? ""),
      valueAddT: prev.valueAddT ?? "",
      paymentP: prev.paymentP ?? "نقدی",
      bestSupplier: prev.bestSupplier ?? "",
      skuSheet: prev.skuSheet ?? null,
      updated: prev.updated || "همین حالا",
      active: leaf.active !== false,
    };
  });
}

function extractSuppliers(skuSheets) {
  const names = new Set();
  Object.values(skuSheets || {}).forEach((sheet) => {
    (sheet.products || []).forEach((p) => {
      (p.inquiries || []).forEach((q) => {
        if (q.supplier) names.add(String(q.supplier).trim());
      });
    });
  });
  // also from family bestSupplier
  return [...names].filter(Boolean).sort((a, b) => a.localeCompare(b, "fa"));
}

function extractBrands(categories, skuSheets) {
  const names = new Set(["دانفوس", "کوپلند", "بیتزر", "زیمنس", "رفکامپ"]);
  const pushFrom = (text) => {
    const t = String(text || "");
    ["دانفوس", "کوپلند", "بیتزر", "زیمنس", "رفکامپ", "مانیروپ", "منیروپ"].forEach((b) => {
      if (t.includes(b)) names.add(b === "مانیروپ" ? "منیروپ" : b);
    });
  };
  (categories || []).forEach((c) => {
    pushFrom(c.title);
    (c.families || []).forEach((f) => pushFrom(f.title));
  });
  Object.values(skuSheets || {}).forEach((sheet) => {
    (sheet.products || []).forEach((p) => {
      pushFrom(p.title);
      if (p.brand) names.add(p.brand);
    });
  });
  return [...names].filter(Boolean).sort((a, b) => a.localeCompare(b, "fa"));
}

function seedState() {
  const categories = clone(PLIST_CATEGORIES).map(ensureCategoryShape);
  // Domain root path from PLIST sheet title: کمپرسور › category › family
  categories.forEach((c) => {
    c.domain = c.domain || "کمپرسور";
  });
  const skuSheets = clone(SKU_SHEETS);
  const supplierNames = extractSuppliers(skuSheets);
  const brandNames = extractBrands(categories, skuSheets);
  return {
    version: 2,
    categories,
    skuSheets,
    suppliers: supplierNames.map((name) => ({
      id: uid("sup"),
      name,
      contact: "",
      paymentDefault: "نقدی",
      note: "",
      active: true,
    })),
    brands: brandNames.map((name) => ({
      id: uid("br"),
      name,
      note: "",
      active: true,
    })),
    productTypes: seedProductTypes(),
    units: [
      { id: uid("u"), name: "دستگاه" },
      { id: uid("u"), name: "عدد" },
      { id: uid("u"), name: "بسته" },
      { id: uid("u"), name: "متر" },
    ],
    paymentTerms: [
      { id: uid("pay"), name: "نقدی" },
      { id: uid("pay"), name: "یک ماهه" },
      { id: uid("pay"), name: "دو هفته‌ای" },
      { id: uid("pay"), name: "سه ماهه" },
      { id: uid("pay"), name: "سایر" },
    ],
  };
}

let state = null;

function migrate(parsed) {
  if (!parsed || !Array.isArray(parsed.categories)) return null;
  parsed.version = 2;
  parsed.categories = parsed.categories.map((c) => {
    const shaped = ensureCategoryShape(c);
    shaped.domain = shaped.domain || "کمپرسور";
    return shaped;
  });
  return parsed;
}

function load() {
  try {
    // prefer v2; also accept legacy v1 key
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) raw = localStorage.getItem("alipoor.catalog.v1");
    if (raw) {
      const parsed = migrate(JSON.parse(raw));
      if (parsed) {
        state = parsed;
        save();
        return state;
      }
    }
  } catch {
    /* fall through to seed */
  }
  state = seedState();
  save();
  return state;
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* quota / private mode */
  }
  window.dispatchEvent(new CustomEvent("catalog:changed", { detail: { api: useApi } }));
}

async function refreshFromApi() {
  const data = await fetchCatalog();
  state = migrate(data) || data;
  useApi = true;
  save();
  return state;
}

/** Apply locally (sync), then push to API and refresh in background. */
function withApi(apiCall, localFn) {
  const result = localFn();
  if (useApi) {
    Promise.resolve()
      .then(() => apiCall())
      .then(() => refreshFromApi())
      .catch((err) => console.warn("API sync failed:", err.message));
  }
  return result;
}

export function getStore() {
  if (!state) load();
  return state;
}

export function isApiOnline() {
  return useApi && apiOnline;
}

/** Resolves after first catalog load (API or local seed). */
export const storeReady = (async () => {
  try {
    if (await ping()) {
      await refreshFromApi();
      console.info("[catalog] connected to API", apiOnline);
      return state;
    }
  } catch (err) {
    console.warn("[catalog] API unavailable, using local seed:", err.message);
  }
  return load();
})();

export function resetStore() {
  state = seedState();
  save();
  return state;
}

export function persist() {
  if (!state) load();
  save();
}

/* ---------- Categories ---------- */
export function listCategories() {
  const s = getStore();
  s.categories = s.categories.map(ensureCategoryShape);
  return s.categories;
}

export function getCategory(id) {
  return listCategories().find((c) => c.id === id) || null;
}

export function upsertCategory(cat) {
  const local = () => {
    const s = getStore();
    const i = s.categories.findIndex((c) => c.id === cat.id);
    const base = i >= 0 ? s.categories[i] : { id: cat.id || uid("cat"), code: "", title: "", families: [], tree: [], discount: "", active: true, domain: "کمپرسور" };
    const next = ensureCategoryShape({ ...base, ...cat, id: cat.id || base.id });
    if (!Array.isArray(cat.tree) && i < 0) next.tree = [];
    syncFamiliesFromTree(next);
    if (i >= 0) s.categories[i] = next;
    else s.categories.push(next);
    save();
    return next;
  };
  if (!useApi) return local();
  const path = cat.id ? `/categories/${cat.id}` : "/categories";
  const method = cat.id ? "put" : "post";
  return withApi(() => api[method](path, cat), local);
}

export function deleteCategory(id) {
  const local = () => {
    const s = getStore();
    s.categories = s.categories.filter((c) => c.id !== id);
    save();
  };
  if (!useApi) return local();
  return withApi(() => api.delete(`/categories/${id}`), local);
}

function findNodeList(cat, pathIds) {
  let list = cat.tree;
  let node = null;
  for (const id of pathIds) {
    node = (list || []).find((n) => n.id === id);
    if (!node) return { list: null, node: null };
    list = node.children;
  }
  return { list: pathIds.length ? (node?.children || null) : cat.tree, node: pathIds.length ? node : null };
}

export function listTreeNodes(categoryId, pathIds = []) {
  const cat = getCategory(categoryId);
  if (!cat) return [];
  const { list } = findNodeList(cat, pathIds);
  return list || [];
}

export function getTreePathNodes(categoryId, pathIds = []) {
  const cat = getCategory(categoryId);
  if (!cat) return [];
  const nodes = [];
  let list = cat.tree;
  for (const id of pathIds) {
    const node = (list || []).find((n) => n.id === id);
    if (!node) break;
    nodes.push(node);
    list = node.children;
  }
  return nodes;
}

export function upsertTreeNode(categoryId, pathIds, nodeData) {
  const local = () => {
    const s = getStore();
    const cat = s.categories.find((c) => c.id === categoryId);
    if (!cat) throw new Error("دسته یافت نشد");
    ensureCategoryShape(cat);
    const parentPath = pathIds || [];
    let list = cat.tree;
    for (const id of parentPath) {
      const parent = list.find((n) => n.id === id);
      if (!parent) throw new Error("گره والد یافت نشد");
      parent.children = parent.children || [];
      list = parent.children;
    }
    const row = emptyTreeNode({
      ...nodeData,
      id: nodeData.id || uid("node"),
      children: nodeData.children || (list.find((n) => n.id === nodeData.id)?.children) || [],
    });
    const i = list.findIndex((n) => n.id === row.id);
    if (i >= 0) list[i] = { ...list[i], ...row, children: row.children?.length ? row.children : list[i].children };
    else list.push(row);
    syncFamiliesFromTree(cat);
    save();
    return row;
  };
  if (!useApi) return local();
  return withApi(
    () => api.post(`/categories/${categoryId}/tree`, { pathIds: pathIds || [], node: nodeData }),
    local
  );
}

export function deleteTreeNode(categoryId, pathIds, nodeId) {
  const local = () => {
    const s = getStore();
    const cat = s.categories.find((c) => c.id === categoryId);
    if (!cat) return;
    ensureCategoryShape(cat);
    let list = cat.tree;
    for (const id of pathIds || []) {
      const parent = list.find((n) => n.id === id);
      if (!parent) return;
      list = parent.children || [];
    }
    const idx = list.findIndex((n) => n.id === nodeId);
    if (idx >= 0) list.splice(idx, 1);
    syncFamiliesFromTree(cat);
    save();
  };
  if (!useApi) return local();
  const q = (pathIds || []).length ? `?path=${encodeURIComponent(pathIds.join(","))}` : "";
  return withApi(() => api.delete(`/categories/${categoryId}/tree/${nodeId}${q}`), local);
}

export function setCategoryMeta(categoryId, meta) {
  const local = () => {
    const s = getStore();
    const cat = s.categories.find((c) => c.id === categoryId);
    if (!cat) throw new Error("دسته یافت نشد");
    ensureCategoryShape(cat);
    if (meta.title != null) cat.title = meta.title;
    if (meta.code != null) cat.code = meta.code;
    if (meta.domain != null) cat.domain = meta.domain;
    if (meta.discount != null) cat.discount = meta.discount;
    if (meta.active != null) cat.active = !!meta.active;
    syncFamiliesFromTree(cat);
    save();
    return cat;
  };
  if (!useApi) return local();
  return withApi(() => api.patch(`/categories/${categoryId}/meta`, meta), local);
}

/* ---------- Families ---------- */
export function listFamilies() {
  const rows = [];
  getStore().categories.forEach((c) => {
    (c.families || []).forEach((f) => rows.push({ ...f, categoryId: c.id, categoryTitle: c.title }));
  });
  return rows;
}

export function upsertFamily(categoryId, family) {
  const local = () => {
    const s = getStore();
    const cat = s.categories.find((c) => c.id === categoryId);
    if (!cat) throw new Error("دسته یافت نشد");
    cat.families = cat.families || [];
    const i = cat.families.findIndex((f) => f.id === family.id);
    const row = {
      id: family.id || uid("fam"),
      code: family.code || "",
      title: family.title || "",
      increaseL: family.increaseL ?? "",
      decreaseD: family.decreaseD ?? "",
      valueAddT: family.valueAddT ?? "",
      paymentP: family.paymentP ?? "نقدی",
      bestSupplier: family.bestSupplier ?? "",
      skuSheet: family.skuSheet ?? null,
      updated: family.updated || "همین حالا",
    };
    if (i >= 0) cat.families[i] = { ...cat.families[i], ...row };
    else cat.families.push(row);
    if (row.skuSheet) {
      s.skuSheets[row.skuSheet] = s.skuSheets[row.skuSheet] || {
        familyCode: row.code,
        familyTitle: row.title,
        typeAttributes: [],
        products: [],
      };
      s.skuSheets[row.skuSheet].familyCode = row.code;
      s.skuSheets[row.skuSheet].familyTitle = row.title;
    }
    save();
    return row;
  };
  if (!useApi) return local();
  return withApi(() => api.post(`/categories/${categoryId}/families`, family), local);
}

export function deleteFamily(categoryId, familyId) {
  const local = () => {
    const s = getStore();
    const cat = s.categories.find((c) => c.id === categoryId);
    if (!cat) return;
    cat.families = (cat.families || []).filter((f) => f.id !== familyId);
    save();
  };
  if (!useApi) return local();
  return withApi(() => api.delete(`/categories/${categoryId}/families/${familyId}`), local);
}

/* ---------- Products ---------- */
export function listProducts() {
  const s = getStore();
  const rows = [];
  Object.entries(s.skuSheets).forEach(([sheetId, sheet]) => {
    (sheet.products || []).forEach((p) => {
      rows.push({
        ...p,
        sheetId,
        familyCode: sheet.familyCode,
        familyTitle: sheet.familyTitle,
        brand: p.brand || inferBrand(p.title),
      });
    });
  });
  return rows;
}

function inferBrand(title) {
  const t = String(title || "");
  for (const b of getStore().brands) {
    if (t.includes(b.name)) return b.name;
  }
  return "";
}

export function upsertProduct(sheetId, product) {
  const local = () => {
    const s = getStore();
    if (!s.skuSheets[sheetId]) {
      s.skuSheets[sheetId] = {
        familyCode: "",
        familyTitle: sheetId,
        typeAttributes: [],
        products: [],
      };
    }
    const sheet = s.skuSheets[sheetId];
    sheet.products = sheet.products || [];
    const i = sheet.products.findIndex((p) => p.code === product.code);
    const row = {
      code: product.code,
      title: product.title || "",
      unit: product.unit || "دستگاه",
      brand: product.brand || inferBrand(product.title),
      stock: product.stock ?? "0",
      listPrice: Number(product.listPrice) || 0,
      decreaseD: product.decreaseD ?? "",
      valueAddT: product.valueAddT ?? "",
      paymentP: product.paymentP ?? "نقدی",
      attrs: product.attrs || {},
      inquiries: product.inquiries || [],
    };
    if (i >= 0) sheet.products[i] = { ...sheet.products[i], ...row };
    else sheet.products.push(row);
    save();
    return row;
  };
  if (!useApi) return local();
  return withApi(() => api.post(`/sheets/${encodeURIComponent(sheetId)}/products`, product), local);
}

export function deleteProduct(sheetId, code) {
  const local = () => {
    const s = getStore();
    const sheet = s.skuSheets[sheetId];
    if (!sheet) return;
    sheet.products = (sheet.products || []).filter((p) => p.code !== code);
    save();
  };
  if (!useApi) return local();
  return withApi(
    () => api.delete(`/sheets/${encodeURIComponent(sheetId)}/products/${encodeURIComponent(code)}`),
    local
  );
}

export function getSkuSheets() {
  return getStore().skuSheets;
}

export function ensureSkuSheet(sheetId, meta = {}) {
  const s = getStore();
  if (!s.skuSheets[sheetId]) {
    s.skuSheets[sheetId] = {
      familyCode: meta.familyCode || "",
      familyTitle: meta.familyTitle || sheetId,
      typeAttributes: meta.typeAttributes || [],
      products: [],
    };
    save();
  }
  return s.skuSheets[sheetId];
}

/* ---------- Suppliers ---------- */
export function listSuppliers() {
  return getStore().suppliers;
}

export function upsertSupplier(sup) {
  const local = () => {
    const s = getStore();
    const i = s.suppliers.findIndex((x) => x.id === sup.id);
    const row = {
      id: sup.id || uid("sup"),
      name: (sup.name || "").trim(),
      contact: sup.contact || "",
      paymentDefault: sup.paymentDefault || "نقدی",
      note: sup.note || "",
      active: sup.active !== false,
    };
    if (!row.name) throw new Error("نام تأمین‌کننده لازم است");
    if (i >= 0) s.suppliers[i] = row;
    else s.suppliers.push(row);
    save();
    return row;
  };
  if (!useApi) return local();
  return withApi(() => api.post("/suppliers", sup), local);
}

export function deleteSupplier(id) {
  const local = () => {
    const s = getStore();
    s.suppliers = s.suppliers.filter((x) => x.id !== id);
    save();
  };
  if (!useApi) return local();
  return withApi(() => api.delete(`/suppliers/${id}`), local);
}

/* ---------- Brands ---------- */
export function listBrands() {
  return getStore().brands;
}

export function upsertBrand(br) {
  const local = () => {
    const s = getStore();
    const i = s.brands.findIndex((x) => x.id === br.id);
    const row = {
      id: br.id || uid("br"),
      name: (br.name || "").trim(),
      note: br.note || "",
      active: br.active !== false,
    };
    if (!row.name) throw new Error("نام برند لازم است");
    if (i >= 0) s.brands[i] = row;
    else s.brands.push(row);
    save();
    return row;
  };
  if (!useApi) return local();
  return withApi(() => api.post("/brands", br), local);
}

export function deleteBrand(id) {
  const local = () => {
    const s = getStore();
    s.brands = s.brands.filter((x) => x.id !== id);
    save();
  };
  if (!useApi) return local();
  return withApi(() => api.delete(`/brands/${id}`), local);
}

/* ---------- Product types ---------- */
export function listProductTypes() {
  return getStore().productTypes;
}

export function upsertProductType(type) {
  const local = () => {
    const s = getStore();
    const i = s.productTypes.findIndex((x) => x.id === type.id);
    const row = {
      id: type.id || uid("type"),
      name: type.name || "",
      source: type.source || "admin",
      hierarchyDefaults: type.hierarchyDefaults || [],
      attributes: type.attributes || [],
    };
    if (i >= 0) s.productTypes[i] = row;
    else s.productTypes.push(row);
    save();
    return row;
  };
  if (!useApi) return local();
  return withApi(() => api.post("/product-types", type), local);
}

export function deleteProductType(id) {
  const local = () => {
    const s = getStore();
    s.productTypes = s.productTypes.filter((x) => x.id !== id);
    save();
  };
  if (!useApi) return local();
  return withApi(() => api.delete(`/product-types/${id}`), local);
}

/* ---------- Units & payment terms ---------- */
export function listUnits() {
  return getStore().units;
}

export function upsertUnit(u) {
  const local = () => {
    const s = getStore();
    const i = s.units.findIndex((x) => x.id === u.id);
    const row = { id: u.id || uid("u"), name: (u.name || "").trim() };
    if (!row.name) throw new Error("نام واحد لازم است");
    if (i >= 0) s.units[i] = row;
    else s.units.push(row);
    save();
    return row;
  };
  if (!useApi) return local();
  return withApi(() => api.post("/units", u), local);
}

export function deleteUnit(id) {
  const local = () => {
    const s = getStore();
    s.units = s.units.filter((x) => x.id !== id);
    save();
  };
  if (!useApi) return local();
  return withApi(() => api.delete(`/units/${id}`), local);
}

export function listPaymentTerms() {
  return getStore().paymentTerms;
}

export function upsertPaymentTerm(p) {
  const local = () => {
    const s = getStore();
    const i = s.paymentTerms.findIndex((x) => x.id === p.id);
    const row = { id: p.id || uid("pay"), name: (p.name || "").trim() };
    if (!row.name) throw new Error("نام شرایط پرداخت لازم است");
    if (i >= 0) s.paymentTerms[i] = row;
    else s.paymentTerms.push(row);
    save();
    return row;
  };
  if (!useApi) return local();
  return withApi(() => api.post("/payment-terms", p), local);
}

export function deletePaymentTerm(id) {
  const local = () => {
    const s = getStore();
    s.paymentTerms = s.paymentTerms.filter((x) => x.id !== id);
    save();
  };
  if (!useApi) return local();
  return withApi(() => api.delete(`/payment-terms/${id}`), local);
}

export function adminStats() {
  const s = getStore();
  return {
    categories: s.categories.length,
    families: s.categories.reduce((n, c) => n + (c.families?.length || 0), 0),
    products: Object.values(s.skuSheets).reduce((n, sh) => n + (sh.products?.length || 0), 0),
    suppliers: s.suppliers.length,
    brands: s.brands.length,
    types: s.productTypes.length,
    units: s.units.length,
    payments: s.paymentTerms.length,
  };
}

export async function adminStatsAsync() {
  if (useApi) {
    try {
      return await fetchStats();
    } catch {
      /* fall through */
    }
  }
  return adminStats();
}

// warm local cache; API hydrate happens via storeReady
getStore();
