import posthog from "posthog-js";
import {
  analyticsConfig,
  isClarityEnabled,
  isGtmEnabled,
  isPostHogEnabled,
} from "./config";

let initialized = false;

function loadScript(src, attrs = {}) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    Object.entries(attrs).forEach(([k, v]) => {
      s.setAttribute(k, v);
    });
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

function ensureGtag() {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag === "function") return;
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
}

function initGoogleTagManager(containerId) {
  if (!containerId || window.__gtmInitialized) return;
  ensureGtag();
  window.__gtmInitialized = true;
  loadScript(`https://www.googletagmanager.com/gtm.js?id=${containerId}`).catch(
    () => {}
  );
}

function initClarity(projectId) {
  if (!projectId || window.__clarityInitialized) return;
  (function (c, l, a, r, i, t, y) {
    c[a] =
      c[a] ||
      function () {
        (c[a].q = c[a].q || []).push(arguments);
      };
    t = l.createElement(r);
    t.async = 1;
    t.src = "https://www.clarity.ms/tag/" + i;
    y = l.getElementsByTagName(r)[0];
    y.parentNode.insertBefore(t, y);
  })(window, document, "clarity", "script", projectId);
  window.__clarityInitialized = true;
}

function initPostHog(key, host) {
  if (!key || window.__posthogInitialized) return;
  posthog.init(key, {
    api_host: host,
    person_profiles: "identified_only",
    capture_pageview: false, // we send on route change
    capture_pageleave: true,
    persistence: "localStorage+cookie",
  });
  window.__posthogInitialized = true;
}

/**
 * Initialize PostHog / Clarity / GTM when env keys are present.
 * Safe to call multiple times; no-ops when keys are empty.
 */
export function initAnalytics() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  if (isPostHogEnabled()) {
    try {
      initPostHog(analyticsConfig.posthogKey, analyticsConfig.posthogHost);
    } catch (err) {
      console.warn("[analytics] PostHog init failed", err);
    }
  }

  if (isClarityEnabled()) {
    try {
      initClarity(analyticsConfig.clarityProjectId);
    } catch (err) {
      console.warn("[analytics] Clarity init failed", err);
    }
  }

  if (isGtmEnabled()) {
    try {
      initGoogleTagManager(analyticsConfig.gtmId);
    } catch (err) {
      console.warn("[analytics] GTM init failed", err);
    }
  }
}

export function getPostHog() {
  if (!isPostHogEnabled() || !window.__posthogInitialized) return null;
  return posthog;
}
