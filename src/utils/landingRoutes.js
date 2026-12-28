const TRACKING_KEYS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "msclkid",
  "ttclid",
  "twclid",
  "wbraid",
  "gbraid",
]);

const isTrackingParam = (key) =>
  TRACKING_KEYS.has(key) || key.startsWith("utm_");

export const LANDING_CATEGORIES = {
  "/power-of-sale": "power_of_sale",
  "/estate-sales": "estate",
  "/off-market": "off_market",
};

export const hasListingSearchParams = (searchParams) =>
  [...searchParams.keys()].some((key) => !isTrackingParam(key));
