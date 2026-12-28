import React from "react";
import Header from "./Header";
import LocationTags from "./LocationTags";
import Listings from "./Listings";

const Assignment = () => (
  <div className="px-4 pt-6 pb-12 sm:px-6 md:p-5 md:mt-28 max-w-7xl mx-auto">
    <Header />
    {/* <LocationTags /> */}
    <Listings />
  </div>
);

export default Assignment;
