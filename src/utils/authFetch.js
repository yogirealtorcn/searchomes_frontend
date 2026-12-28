import { getOrCreateBrowserId } from "./browserId";

const TOKEN_KEY = "searchhomes_user_token";

/**
 * fetch wrapper that attaches progressive-auth headers.
 */
export async function authFetch(url, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const browserId = getOrCreateBrowserId();
  const headers = {
    ...(options.headers || {}),
    "X-Browser-Id": browserId,
  };

  if (token) {
    headers["X-User-Token"] = token;
  }

  return fetch(url, {
    ...options,
    cache: "no-store",
    headers,
  });
}

export function getUserToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}
