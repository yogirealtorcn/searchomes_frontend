

const trim = (v) => (typeof v === "string" ? v.trim() : "");

export const analyticsConfig = {
  posthogKey: trim(import.meta.env.VITE_POSTHOG_KEY),
  posthogHost:
    trim(import.meta.env.VITE_POSTHOG_HOST) || "https://us.i.posthog.com",
  clarityProjectId: trim(import.meta.env.VITE_CLARITY_PROJECT_ID),
  gtmId: trim(import.meta.env.VITE_GTM_ID),
};

export const isPostHogEnabled = () => Boolean(analyticsConfig.posthogKey);
export const isClarityEnabled = () => Boolean(analyticsConfig.clarityProjectId);
export const isGtmEnabled = () => Boolean(analyticsConfig.gtmId);

export const isAnyAnalyticsEnabled = () =>
  isPostHogEnabled() || isClarityEnabled() || isGtmEnabled();
