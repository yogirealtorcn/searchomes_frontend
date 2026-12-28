import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  rememberCampaignParams,
  trackFirstVisitOnce,
  trackPageView,
} from "../../utils/trackEvent";

/**
 * App-wide: first_visit (once) + page_view on every route change.
 */
const UserActionTracker = () => {
  const location = useLocation();
  const prevPathRef = useRef("");

  useEffect(() => {
    trackFirstVisitOnce();
  }, []);

  useEffect(() => {
    rememberCampaignParams(location.search);
    const path = `${location.pathname}${location.search}`;
    const fromPath = prevPathRef.current;
    prevPathRef.current = path;
    trackPageView(path, fromPath);
  }, [location.pathname, location.search]);

  return null;
};

export default UserActionTracker;
