import { Navigate, useSearchParams } from "react-router-dom";
import DealLandingPage from "../../pages/DealLandingPage";
import EstateSaleLanding from "../../pages/EstateSaleLanding";

const LISTING_PATHS = {
  power_of_sale: "/power-of-sale/all",
  estate: "/estate-sales/all",
  off_market: "/off-market/all",
};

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

const DealLandingRoute = ({ category }) => {
  const [searchParams] = useSearchParams();
  const listingPath = LISTING_PATHS[category];
  const query = searchParams.toString();
  const hasListingSearch = [...searchParams.keys()].some(
    (key) => !isTrackingParam(key)
  );

  if (hasListingSearch && listingPath) {
    return <Navigate to={`${listingPath}?${query}`} replace />;
  }

  if (category === "estate") {
    return <EstateSaleLanding />;
  }

  return <DealLandingPage key={category} category={category} />;
};

export default DealLandingRoute;
