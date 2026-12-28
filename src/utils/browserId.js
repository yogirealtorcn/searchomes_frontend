const BROWSER_ID_KEY = "searchhomes_browser_id";
const COOKIE_NAME = "searchhomes_bid";
const COOKIE_MAX_AGE_DAYS = 400;

function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Last resort — prefer UUID; this form only if crypto missing
  return `bh_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

function readCookie(name) {
  try {
    const match = document.cookie.match(
      new RegExp(`(?:^|; )${name.replace(/[$()*+.?[\\\]^{|}]/g, "\\$&")}=([^;]*)`)
    );
    return match ? decodeURIComponent(match[1]) : "";
  } catch {
    return "";
  }
}

function writeCookie(name, value) {
  try {
    const maxAge = COOKIE_MAX_AGE_DAYS * 24 * 60 * 60;
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
  } catch {
    // ignore
  }
}

/**
 * Stable device id: localStorage + cookie mirror.
 * Survives more reloads; new id only when both are empty.
 */
export function getOrCreateBrowserId() {
  let id = "";

  try {
    id = localStorage.getItem(BROWSER_ID_KEY) || "";
  } catch {
    id = "";
  }

  if (!id) {
    id = readCookie(COOKIE_NAME);
  }

  if (!id) {
    id = createId();
  }

  try {
    localStorage.setItem(BROWSER_ID_KEY, id);
  } catch {
    // ignore
  }
  writeCookie(COOKIE_NAME, id);

  return id;
}

export function hasBrowserId() {
  try {
    return Boolean(localStorage.getItem(BROWSER_ID_KEY) || readCookie(COOKIE_NAME));
  } catch {
    return Boolean(readCookie(COOKIE_NAME));
  }
}

export { BROWSER_ID_KEY };
