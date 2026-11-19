const DEFAULT_API_BASE = (() => {
  if (typeof window === "undefined") return "http://localhost:4000";

  const { hostname, origin, protocol } = window.location;
  const host = (hostname || "localhost").replace(/^\[|\]$/g, "");
  const isLocalDevelopmentHost = host === "localhost" || host === "::1" || host === "0.0.0.0" ||
    /^127\./.test(host) || /^192\.168\./.test(host) || /^10\./.test(host);
  if (!isLocalDevelopmentHost) {
    if (/netlify\.app|yolaaiinfohub/i.test(host)) {
      return "https://yolaaiinfohub-authentication.onrender.com";
    }
    return origin || "http://localhost:4000";
  }

  const formattedHost = host.includes(":") && host !== "localhost" ? `[${host}]` : host;
  return `${protocol}//${formattedHost}:4000`;
})();

export const API_BASE = typeof window !== "undefined"
  ? String(window.API_BASE_URL || window.API_BASE || window.__API_BASE__ || DEFAULT_API_BASE).replace(/\/$/, "")
  : DEFAULT_API_BASE;

export let backendOnline = null; // null = unknown, true/false once probed

async function request(path, { method = "GET", body, headers = {}, timeout = 15000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: "include",
      signal: ctrl.signal,
      headers: body instanceof FormData ? headers : { "Content-Type": "application/json", ...headers },
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const data = text ? safeJson(text) : null;
    if (!res.ok) {
      const message = (data && (data.error || data.message)) || `Request failed (${res.status})`;
      throw Object.assign(new Error(message), { status: res.status, data });
    }
    backendOnline = true;
    return data;
  } catch (err) {
    if (err.name === "AbortError") {
      throw Object.assign(new Error("The server took too long to respond. This request can be retried."), {
        offline: true,
      });
    }
    if (err instanceof TypeError) {
      backendOnline = false;
      throw Object.assign(new Error("Backend is offline — running in local/offline mode."), {
        offline: true,
      });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function safeJson(text) {
  try { return JSON.parse(text); } catch { return { raw: text }; }
}

export const api = {
  health: () => request("/api/health"),

  accountData: () => request("/api/user-data"),
  saveAccountData: (key, value) => request(`/api/user-data/${encodeURIComponent(key)}`, {
    method: "PUT",
    body: { value },
    timeout: 30000,
  }),
  deleteAccountData: (key) => request(`/api/user-data/${encodeURIComponent(key)}`, { method: "DELETE" }),

  classify: (payload) => request("/api/classify", { method: "POST", body: payload, timeout: 60000 }),

  createReport: (formData) => request("/api/reports", { method: "POST", body: formData, timeout: 60000 }),
  listReports: (params = {}) => request(`/api/reports?${new URLSearchParams(params)}`),
  trackReport: (code) => request(`/api/reports/${encodeURIComponent(code)}`),

  login: (email, password) => request("/api/auth/login", { method: "POST", body: { email, password } }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  me: () => request("/api/auth/me"),

  adminReports: (params = {}) => request(`/api/admin/reports?${new URLSearchParams(params)}`),
  updateReport: (id, patch) => request(`/api/admin/reports/${id}`, { method: "PATCH", body: patch }),
  adminStats: () => request("/api/admin/stats"),
  publishAlert: (payload) => request("/api/admin/alerts", { method: "POST", body: payload }),

  centres: () => request("/api/centres"),
  wasteCategories: () => request("/api/waste-categories"),
  schedule: () => request("/api/schedule"),
  tips: () => request("/api/tips"),
  adminContentList: () => request("/api/admin/content"),
  adminContent: (collection) => request(`/api/admin/content/${encodeURIComponent(collection)}`),
  saveAdminContent: (collection, payload) => request(`/api/admin/content/${encodeURIComponent(collection)}`, {
    method: "PUT",
    body: payload,
  }),
  leaderboard: () => request("/api/leaderboard"),
  alerts: () => request("/api/alerts"),
  wasteLog: {
    list: () => request("/api/waste-log"),
    add: (payload) => request("/api/waste-log", { method: "POST", body: payload }),
  },
};

/** Try the backend, fall back to bundled JSON when it is not running. */
export async function withFallback(fn, fallbackPath) {
  try {
    return { data: await fn(), source: "server" };
  } catch (err) {
    if (!fallbackPath || !err?.offline) throw err;
    const res = await fetch(fallbackPath, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Could not load bundled EcoInfo data (${res.status}).`, { cause: err });
    return { data: await res.json(), source: "local" };
  }
}
