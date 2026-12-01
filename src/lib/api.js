"use client";

// Backend (Express) e request pathanor helper — Better Auth er JWT automatic jure dey.
// Token ~15 minute valid thake, tai cache kore rakha hoy ar 401 pele ekbar refresh kore retry kore.

export const BACKEND_URL = `${process.env.NEXT_PUBLIC_BACKEND_URL}/api`;

let cachedToken = null;
let cachedExp = 0;
let inflight = null;

const decodeExp = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return (payload.exp || 0) * 1000;
  } catch {
    return 0;
  }
};

export async function getAuthToken(forceRefresh = false) {
  if (!forceRefresh && cachedToken && cachedExp - 30_000 > Date.now()) return cachedToken;
  if (inflight) return inflight;

  inflight = fetch("/api/auth/token", { credentials: "include" })
    .then(async (res) => {
      if (!res.ok) return null; // login kora nai
      const { token } = await res.json();
      cachedToken = token || null;
      cachedExp = token ? decodeExp(token) : 0;
      return cachedToken;
    })
    .catch(() => null)
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

export function clearAuthToken() {
  cachedToken = null;
  cachedExp = 0;
}

// fetch() er motoi kaj kore, shudhu Authorization header add kore.
// `url` puro URL ba "/profile" er moto path dite paren.
export async function apiFetch(url, options = {}) {
  const fullUrl = url.startsWith("http") ? url : `${BACKEND_URL}${url}`;

  const send = async (token) => {
    const headers = new Headers(options.headers || {});
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return fetch(fullUrl, { ...options, headers });
  };

  let res = await send(await getAuthToken());
  if (res.status === 401) {
    const fresh = await getAuthToken(true);
    if (fresh) res = await send(fresh);
  }
  return res;
}

// axios use kora page er jonno
export async function authHeaders() {
  const token = await getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
