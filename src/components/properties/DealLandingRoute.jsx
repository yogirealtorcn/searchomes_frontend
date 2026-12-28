import { Navigate, useSearchParams } from "react-router-dom";
import DealLandingPage from "../../pages/DealLandingPage";
import EstateSaleLanding from "../../pages/EstateSaleLanding";
import { hasListingSearchParams } from "../../utils/landingRoutes";

const LISTING_PATHS = {
  power_of_sale: "/power-of-sale/all",
  estate: "/estate-sales/all",
  off_market: "/off-market/all",
};

const DealLandingRoute = ({ category }) => {
  const [searchParams] = useSearchParams();
  const listingPath = LISTING_PATHS[category];
  const query = searchParams.toString();
  const hasListingSearch = hasListingSearchParams(searchParams);

  if (hasListingSearch && listingPath) {
    return <Navigate to={`${listingPath}?${query}`} replace />;
  }

  if (category === "estate") {
    return <EstateSaleLanding />;
  }

  return <DealLandingPage category={category} />;
};

export default DealLandingRoute;
