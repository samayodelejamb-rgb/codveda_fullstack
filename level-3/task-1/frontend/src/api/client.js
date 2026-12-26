const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");

let authToken = sessionStorage.getItem("auth_token") || "";

export function setAuthToken(token) {
  authToken = token || "";
  if (authToken) {
    sessionStorage.setItem("auth_token", authToken);
  } else {
    sessionStorage.removeItem("auth_token");
  }
}

export async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...options,
    headers,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail = Array.isArray(data?.details) ? data.details.join(", ") : "";
    throw new Error(detail || data?.error || `Request failed (${res.status})`);
  }
  return data;
}   