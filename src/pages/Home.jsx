import React from "react";
import Hero from "../components/Hero";
import Companies from "../components/Companies";
import Features from "../components/Features";
import Properties from "../components/propertiesshow";
import Steps from "../components/Steps";
import Testimonials from "../components/testimonial";
import Blog from "../components/Blog";
import PriceDropSection from "../components/home/PriceDropSection";
// import ResaleHomesSection from "../components/home/ResaleHomesSection";
import PropertyDealsSection from "../components/home/PropertyDealsSection";
// import TrustedBuildersSection from "../components/home/TrustedBuildersSection";
import StoriesSection from "../components/home/StoriesSection";
import Contact from "./Contact";
// import ExclusiveAssignment from "../components/blog/ExclusiveAssignment";

const Home = () => {
  return (
    <div>
      {/* <Hero /> */}
      <Companies />
      <Features />
      <PriceDropSection />
      {/* <ResaleHomesSection /> */}
      <PropertyDealsSection />
      {/* <TrustedBuildersSection /> */}
      {/* <ExclusiveAssignment /> */}
      {/* <Contact/> */}
      {/* <StoriesSection /> */}
      {/* <Properties /> */}
      {/* <Steps /> */}
      <Testimonials />
      <Blog />
    </div>
  );
};

export default Home;
