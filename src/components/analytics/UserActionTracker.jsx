import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  rememberCampaignParams,
  trackFirstVisitOnce,
  trackOffMarketVisitOnce,
  trackPageView,
} from "../../utils/trackEvent";
import {
  LANDING_CATEGORIES,
  hasListingSearchParams,
} from "../../utils/landingRoutes";

/**
 * App-wide: first_visit (once) + page_view on every route change.
 */
const UserActionTracker = () => {
  const location = useLocation();
  const prevPathRef = useRef("");

  useEffect(() => {
    const campaign = rememberCampaignParams(location.search);
    trackFirstVisitOnce();

    const pathname = location.pathname.replace(/\/+$/, "") || "/";
    const landing = LANDING_CATEGORIES[pathname];
    const isRedirect =
      pathname === "/power-of-sale-homes" ||
      (landing && hasListingSearchParams(new URLSearchParams(location.search)));
    if (isRedirect) return;

    const path = `${location.pathname}${location.search}`;
    const fromPath = prevPathRef.current;
    prevPathRef.current = path;
    trackPageView(path, fromPath, landing ? { ...campaign, landing } : {});

    if (pathname === "/off-market" || pathname.startsWith("/off-market/")) {
      trackOffMarketVisitOnce(path, campaign);
    }
  }, [location.pathname, location.search]);

  return null;
};

export default UserActionTracker;
