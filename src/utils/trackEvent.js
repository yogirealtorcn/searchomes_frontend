import { API_BASE_URL } from "../config";
import { getOrCreateBrowserId } from "./browserId";

const TOKEN_KEY = "searchhomes_user_token";
const FIRST_VISIT_KEY = "searchhomes_first_visit_logged";

/**
 * Fire-and-forget user action → POST /api/events
 * Never throws; never blocks UI.
 */
export async function trackEvent(type, meta = {}) {
  try {
    const browserId = getOrCreateBrowserId();
    if (!browserId || !type) return;

    const headers = {
      "Content-Type": "application/json",
      "X-Browser-Id": browserId,
    };
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers["X-User-Token"] = token;

    await fetch(`${API_BASE_URL}/api/events`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        type,
        browserId,
        meta,
        timestamp: new Date().toISOString(),
      }),
      keepalive: true,
    });
  } catch {
    // swallow — analytics must not break the app
  }
}

const CAMPAIGN_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
];
const CAMPAIGN_STORE_KEY = "searchomes_campaign";

/** Parse UTM params and Meta click id from the current URL. */
export function readUtmParams(search = window.location.search) {
  const params = new URLSearchParams(search);
  const pick = (key) => params.get(key) || "";
  return {
    utm_source: pick("utm_source"),
    utm_medium: pick("utm_medium"),
    utm_campaign: pick("utm_campaign"),
    utm_term: pick("utm_term"),
    utm_content: pick("utm_content"),
    fbclid: pick("fbclid"),
  };
}

/**
 * Keep the latest ad parameters for this tab.
 * A later form submit still has the campaign after the query string is gone.
 */
export function rememberCampaignParams(search = window.location.search) {
  const current = readUtmParams(search);
  let stored = {};
  try {
    stored = JSON.parse(sessionStorage.getItem(CAMPAIGN_STORE_KEY) || "{}");
  } catch {
    stored = {};
  }

  const hasCurrent = CAMPAIGN_KEYS.some((key) => current[key]);
  if (!hasCurrent) return stored;

  const next = { ...stored };
  CAMPAIGN_KEYS.forEach((key) => {
    if (current[key]) next[key] = current[key];
  });
  next.landingUrl = window.location.href;
  next.referrer = document.referrer || stored.referrer || "";
  try {
    sessionStorage.setItem(CAMPAIGN_STORE_KEY, JSON.stringify(next));
  } catch {
    // ignore private-mode storage failures
  }
  return next;
}

/**
 * Log first visit once per browser (localStorage + server dedupe).
 */
export function trackFirstVisitOnce() {
  try {
    if (localStorage.getItem(FIRST_VISIT_KEY) === "1") return;
  } catch {
    // continue — still try server
  }

  const utm = readUtmParams();
  trackEvent("first_visit", {
    ...utm,
    landingPath: `${window.location.pathname}${window.location.search}`,
    referrer: document.referrer || "",
    userAgent: navigator.userAgent || "",
  }).finally(() => {
    try {
      localStorage.setItem(FIRST_VISIT_KEY, "1");
    } catch {
      // ignore
    }
  });
}

export function trackSearch(query, extra = {}) {
  const q = String(query || "").trim();
  if (!q) return;
  return trackEvent("search", {
    query: q,
    path: window.location.pathname,
    ...extra,
  });
}

export function trackPropertyClick(property, extra = {}) {
  if (!property?.ListingKey) return;
  return trackEvent("property_click", {
    listingKey: property.ListingKey,
    listPrice: property.ListPrice ?? null,
    city: property.City || property.CityRegion || "",
    address: property.publicAddress || "",
    transactionType: property.TransactionType || "",
    path: window.location.pathname,
    ...extra,
  });
}

export function trackPageView(path, fromPath = "") {
  return trackEvent("page_view", {
    path,
    fromPath: fromPath || "",
    search: window.location.search || "",
  });
}
