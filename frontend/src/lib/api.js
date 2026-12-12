import axios from "axios";

export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API, withCredentials: true });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("pos_token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

// Renovacao automatica da sessao: num erro 401 tenta /auth/refresh uma vez e
// repete o pedido original. Se o refresh falhar, limpa a sessao e volta ao login.
let refreshPromise = null;

const isAuthFreeUrl = (url = "") =>
  url.includes("/auth/login") || url.includes("/auth/refresh");

async function tryRefresh() {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(
        `${API}/auth/refresh`,
        { refresh_token: localStorage.getItem("pos_refresh") },
        { withCredentials: true }
      )
      .then(({ data }) => {
        if (!data?.access_token) throw new Error("sem token");
        localStorage.setItem("pos_token", data.access_token);
        if (data.refresh_token) localStorage.setItem("pos_refresh", data.refresh_token);
        return data.access_token;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function forceLogout() {
  localStorage.removeItem("pos_token");
  localStorage.removeItem("pos_refresh");
  if (!window.location.pathname.startsWith("/login")) {
    window.location.href = "/login";
  }
}

api.interceptors.response.use(
  (r) => r,
  async (error) => {
    const cfg = error.config;
    const status = error.response?.status;
    if (
      status === 401 &&
      cfg &&
      !cfg._retry &&
      !isAuthFreeUrl(cfg.url)
    ) {
      cfg._retry = true;
      try {
        const token = await tryRefresh();
        cfg.headers.Authorization = `Bearer ${token}`;
        return api(cfg);
      } catch (e) {
        forceLogout();
        return Promise.reject(error);
      }
    }
    if (status === 401 && isAuthFreeUrl(cfg.url) && !cfg.url.includes("/auth/login")) {
      forceLogout();
    }
    return Promise.reject(error);
  }
);

export function errMsg(e) {
  const d = e?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x?.msg || JSON.stringify(x)).join(" ");
  return e?.message || "Erro inesperado";
}

export const kz = (v) =>
  new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    Number(v || 0)
  );

export const kzFull = (v) => `${kz(v)} Kz`;
