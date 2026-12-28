import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { initAnalytics } from "../../analytics/initAnalytics";
import { trackPageView, identifyAnalyticsUser } from "../../analytics/track";
import { getOrCreateBrowserId } from "../../utils/browserId";

/**
 * Boots PostHog / Clarity / GA (when env keys exist)
 * and sends a pageview on every client-side route change.
 */
const WebAnalytics = () => {
  const location = useLocation();
  const booted = useRef(false);

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    initAnalytics();
    identifyAnalyticsUser(getOrCreateBrowserId());
  }, []);

  useEffect(() => {
    const path = `${location.pathname}${location.search}`;
    trackPageView(path);
  }, [location.pathname, location.search]);

  return null;
};

export default WebAnalytics;
