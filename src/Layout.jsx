import React, { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar/Navbar";
import Home from "./pages/Home";
import MapSearch from "./components/mapSearch/MapSearch";
import ListingsPage from "./components/properties/abra/ListingsPage";
import ShowListingAfterSearch from "./components/properties/abra/ShowListingAfterSearch";
import ListingPageLease from "./components/properties/abra/ListingsPageLease";
import BlogSection from "./components/blog/BlogSection";
import Aboutus from "./pages/About";
import Contact from "./pages/Contact";
import Assignment from "./components/assignment/Assignment";
import Footer from "./components/footer";
import Hero from "./components/Hero";
import HomeSearchBar from "./components/HomeSearchBar";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsAndConditions from "./pages/TermsAndConditions";
import SearchByLocation from "./components/properties/abra/SearchByLocation";
import AddressSpecficSearch from "./components/properties/abra/AddressSpecficSearch";
import SoldHomeSearch from "./components/properties/abra/SoldHomeSearch";
import PriceDropSearch from "./components/properties/abra/PriceDropSearch";
import ProgressiveSignupModal from "./components/auth/ProgressiveSignupModal";
import PropertyDetailPage from "./components/properties/PropertyDetailPage";
import UserActionTracker from "./components/analytics/UserActionTracker";
import WebAnalytics from "./components/analytics/WebAnalytics";
import ClassificationListingsPage from "./components/properties/ClassificationListingsPage";
import OffMarket from "./pages/OffMarket";
import OffMarketPropertyPage from "./pages/OffMarketPropertyPage";
import DealLandingRoute from "./components/properties/DealLandingRoute";
import AdminOffMarket from "./pages/AdminOffMarket";
import { useAuth } from "./context/AuthContext";

const LISTING_PATHS = new Set([
  "/sale/all",
  "/show/all",
  "/sold-home-search",
  "/price-drop-search",
  "/search/all",
  "/address/all",
  "/lease/all",
  "/power-of-sale/all",
  "/estate-sales/all",
  "/off-market/all",
]);

const Layout = () => {
  const location = useLocation();
  const { closeSignup } = useAuth();
  const showListingSearch = LISTING_PATHS.has(location.pathname);

  // Signup lives on listing pages now — close it if user navigates back to home
  useEffect(() => {
    if (location.pathname === "/") closeSignup();
  }, [location.pathname, closeSignup]);

  return (
    <div className={/^\/(estate-sales|off-market|power-of-sale)\/?$/.test(location.pathname) ? "site-shell estate-page w-full min-w-0" : "site-shell w-full min-w-0 min-h-screen"}>
      <UserActionTracker />
      <WebAnalytics />
      {location.pathname === "/" ? (
        <div className="w-full bg-white">
          <Navbar />
          <Hero />
        </div>
      ) : (
        <Navbar />
      )}

      {showListingSearch ? (
        <div className="listing-page-search px-4 pt-4 sm:px-6 sm:pt-6">
          <HomeSearchBar variant="listing" syncQuery className="w-full" />
        </div>
      ) : null}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/map" element={<MapSearch />} />
        <Route path="/sale/all" element={<ListingsPage />} />
        <Route path="/show/all" element={<ShowListingAfterSearch />} />
        <Route path="/sold-home-search" element={<SoldHomeSearch />} />
        <Route path="/price-drop-search" element={<PriceDropSearch />} />
        <Route path="/search/all" element={<SearchByLocation />} />
        <Route path="/address/all" element={<AddressSpecficSearch />} />
        <Route path="/lease/all" element={<ListingPageLease />} />
        <Route path="/property/:slug" element={<PropertyDetailPage />} />
        <Route
          path="/power-of-sale-homes"
          element={<Navigate to="/power-of-sale" replace />}
        />
        <Route
          path="/power-of-sale"
          element={<DealLandingRoute category="power_of_sale" />}
        />
        <Route
          path="/power-of-sale/all"
          element={<ClassificationListingsPage category="power_of_sale" />}
        />
        <Route
          path="/estate-sales"
          element={<DealLandingRoute category="estate" />}
        />
        <Route
          path="/estate-sales/all"
          element={<ClassificationListingsPage category="estate" />}
        />
        <Route path="/admin/off-market" element={<AdminOffMarket />} />
        <Route
          path="/off-market"
          element={<DealLandingRoute category="off_market" />}
        />
        <Route path="/off-market/all" element={<OffMarket />} />
        <Route path="/off-market/:id" element={<OffMarketPropertyPage />} />
        <Route path="/blogs" element={<BlogSection />} />
        <Route path="/about" element={<Aboutus />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/term-and-condition" element={<TermsAndConditions />} />
        <Route path="/assignment" element={<Assignment />} />
      </Routes>

      <Footer />
      <ProgressiveSignupModal />
    </div>
  );
};

export default Layout;
