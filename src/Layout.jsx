import React, { useState, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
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
import LoginModal from "./components/auth/LoginModal";
import Hero from "./components/Hero";
import bgImageDesktop from "./assets/Newsh.png";
import bgImageMobile from "./assets/bgMobile.PNG"; 
import Signup from "./components/signup";
import Login from "./components/auth/Login";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsAndConditions from "./pages/TermsAndConditions";
import SearchByLocation from "./components/properties/abra/SearchByLocation";
import AddressSpecficSearch from "./components/properties/abra/AddressSpecficSearch";
import SoldHomeSearch from "./components/properties/abra/SoldHomeSearch";
import PriceDropSearch from "./components/properties/abra/PriceDropSearch";

const Layout = () => {
  const location = useLocation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [backgroundImage, setBackgroundImage] = useState(bgImageDesktop);

  const handleLoginClick = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  useEffect(() => {
    const checkScreenSize = () => {
      if (window.innerWidth <= 768) {
        setBackgroundImage(bgImageMobile);
      } else {
        setBackgroundImage(bgImageDesktop);
      }
    };

    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);
    return () => window.removeEventListener("resize", checkScreenSize);
  }, []);

  return (
    <div className="w-full min-h-screen">
      {location.pathname === "/" ? (
        <div
          className="w-full bg-cover bg-center bg-no-repeat md:h-[700px] h-[700px]"
          style={{ backgroundImage: `url(${backgroundImage})` }}
        >
          <Navbar />
          <Hero />
        </div>
      ) : (
        <Navbar onLoginClick={handleLoginClick} />
      )}

      {isModalOpen && <LoginModal onClose={closeModal} />}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/map" element={<MapSearch />} />
        <Route path="/sale/all" element={<ListingsPage />} />
                {/* show added here  */}
        <Route path="/show/all" element={<ShowListingAfterSearch />} />
        <Route path="/sold-home-search" element={<SoldHomeSearch />} />
        <Route path="/price-drop-search" element={<PriceDropSearch />} />
        <Route path="/search/all" element={<SearchByLocation />} />
        <Route path="/address/all" element={<AddressSpecficSearch />} />
        <Route path="/lease/all" element={<ListingPageLease />} />
        <Route path="/blogs" element={<BlogSection />} />
        <Route path="/about" element={<Aboutus />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/term-and-condition" element={<TermsAndConditions />} />
        <Route path="/assignment" element={<Assignment />} />
      </Routes>

      <Footer />
    </div>
  );
};

export default Layout;
