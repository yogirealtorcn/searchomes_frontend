import { API_BASE_URL } from "../config";
import { getOrCreateBrowserId } from "./browserId";

const TOKEN_KEY = "searchhomes_user_token";
const FIRST_VISIT_KEY = "searchhomes_first_visit_logged";
const FIRST_VISIT_PENDING_KEY = "searchhomes_first_visit_pending";
const OFF_MARKET_VISIT_KEY = "searchomes_off_market_visit_logged";

let firstVisitInFlight = false;
let offMarketVisitInFlight = false;

/**
 * Fire-and-forget user action → POST /api/events
 * Never throws; never blocks UI.
 */
export async function trackEvent(type, meta = {}, timestamp) {
  try {
    const browserId = getOrCreateBrowserId();
    if (!browserId || !type) return false;

    const headers = {
      "Content-Type": "application/json",
      "X-Browser-Id": browserId,
    };
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers["X-User-Token"] = token;

    const res = await fetch(`${API_BASE_URL}/api/events`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        type,
        browserId,
        meta,
        timestamp: timestamp || new Date().toISOString(),
      }),
      keepalive: true,
    });
    return res.ok;
  } catch {
    // swallow — analytics must not break the app
    return false;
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
  if (firstVisitInFlight) return;
  let pending = null;
  try {
    if (localStorage.getItem(FIRST_VISIT_KEY) === "1") return;
    pending = JSON.parse(localStorage.getItem(FIRST_VISIT_PENDING_KEY) || "null");
  } catch {
    // continue — still try server
  }

  // Keep the original landing details so a retry after a failed save keeps the UTM data.
  if (!pending?.meta) {
    pending = {
      timestamp: new Date().toISOString(),
      meta: {
        ...readUtmParams(),
        landingPath: `${window.location.pathname}${window.location.search}`,
        referrer: document.referrer || "",
        userAgent: navigator.userAgent || "",
      },
    };
    try {
      localStorage.setItem(FIRST_VISIT_PENDING_KEY, JSON.stringify(pending));
    } catch {
      // ignore
    }
  }

  firstVisitInFlight = true;
  trackEvent("first_visit", pending.meta, pending.timestamp).then((saved) => {
    firstVisitInFlight = false;
    if (!saved) return;
    try {
      localStorage.setItem(FIRST_VISIT_KEY, "1");
      localStorage.removeItem(FIRST_VISIT_PENDING_KEY);
    } catch {
      // ignore
    }
  });
}

/** Log an off-market visit once per tab session, with the campaign that brought the visitor. */
export function trackOffMarketVisitOnce(path, campaign = {}) {
  if (offMarketVisitInFlight) return;
  try {
    if (sessionStorage.getItem(OFF_MARKET_VISIT_KEY) === "1") return;
  } catch {
    // continue
  }

  offMarketVisitInFlight = true;
  trackEvent("off_market_visit", {
    ...readUtmParams(),
    landingPath: path,
    referrer: document.referrer || "",
    ...campaign,
    path,
  }).then((saved) => {
    offMarketVisitInFlight = false;
    if (!saved) return;
    try {
      sessionStorage.setItem(OFF_MARKET_VISIT_KEY, "1");
    } catch {
      // ignore
    }
  });
}

export function trackListingPageChange(fromPage, toPage, extra = {}) {
  if (fromPage === toPage) return;
  return trackEvent("listing_page_change", {
    fromPage,
    toPage,
    path: window.location.pathname,
    search: window.location.search || "",
    ...extra,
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

export function trackPageView(path, fromPath = "", extra = {}) {
  return trackEvent("page_view", {
    ...extra,
    path,
    fromPath: fromPath || "",
    search: window.location.search || "",
  });
}
