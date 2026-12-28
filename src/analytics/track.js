import { isGtmEnabled, isPostHogEnabled } from "./config";
import { getPostHog } from "./initAnalytics";

/**
 * SPA page view → PostHog (GTM and Clarity record page views automatically).
 */
export function trackPageView(path) {
  const url = path || `${window.location.pathname}${window.location.search}`;

  if (isPostHogEnabled()) {
    const ph = getPostHog();
    ph?.capture("$pageview", { $current_url: window.location.origin + url });
  }
}

/**
 * Custom event → PostHog + GA4.
 * @param {string} name
 * @param {Record<string, unknown>} [props]
 */
export function trackAnalyticsEvent(name, props = {}) {
  if (!name) return;

  if (isPostHogEnabled()) {
    getPostHog()?.capture(name, props);
  }

  if (isGtmEnabled() && typeof window.gtag === "function") {
    window.gtag("event", name, props);
  }

  // Optional Clarity custom tags
  if (typeof window.clarity === "function") {
    try {
      window.clarity("event", name);
    } catch {
      // ignore
    }
  }
}

/** Attach stable browser id to PostHog when available. */
export function identifyAnalyticsUser(browserId, traits = {}) {
  if (!browserId || !isPostHogEnabled()) return;
  getPostHog()?.identify(browserId, traits);
}
