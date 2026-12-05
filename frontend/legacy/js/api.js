/**
 * Backend API client — talks to Express (/api/*) when the app is served by Node.
 * Falls back silently when offline / static-only.
 */

const DEFAULT_BASE = (() => {
  if (typeof window !== "undefined" && window.ALIPOOR_API) return window.ALIPOOR_API;
  // same-origin when served by Express; otherwise default local API
  if (typeof location !== "undefined") {
    if (location.port === "3001" || location.origin.includes(":3001")) return `${location.origin}/api`;
    return `http://127.0.0.1:3001/api`;
  }
  return "http://127.0.0.1:3001/api";
})();

export let apiBase = DEFAULT_BASE;
export let apiOnline = false;

async function request(method, path, body) {
  const opts = {
    method,
    headers: { Accept: "application/json" },
  };
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${apiBase}${path}`, opts);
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
  if (res.status === 204) return null;
  return res.json();
}

export async function ping() {
  try {
    const j = await request("GET", "/health");
    apiOnline = !!j?.ok;
    return apiOnline;
  } catch {
    apiOnline = false;
    return false;
  }
}

export async function fetchCatalog() {
  const data = await request("GET", "/catalog");
  apiOnline = true;
  return data;
}

export async function fetchStats() {
  return request("GET", "/stats");
}

export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  patch: (path, body) => request("PATCH", path, body),
  delete: (path) => request("DELETE", path),
};
