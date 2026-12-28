import React from "react";
import PropertyCard from "./PropertyCard";
import { trackEvent } from "../../utils/trackEvent";

const listings = [
  {
    id: 1, // Added unique ID
    image: "/images/property1.jpg",
    price: "$568,000",
    beds: "1B+D",
    baths: "1",
    address: "1152 Dupont St",
    occupancy: "2025-02-15",
    link: "https://www.homapp.ca/" // Added link for each property
  },
  {
    id: 2,
    image: "/images/property2.jpg",
    price: "$999,000",
    beds: "3B",
    baths: "3",
    address: "1000 Elgin Mills Rd East",
    occupancy: "August 2024",
    link: "https://www.homapp.ca/"
  },
  {
    id: 3,
    image: "/images/property3.jpg",
    price: "$1,190,000",
    beds: "3B",
    baths: "4",
    address: "Bathurst St / King Rd",
    occupancy: "2025",
    link: "https://www.homapp.ca/"
  },
  {
    id: 4,
    image: "/images/property4.jpg",
    price: "$798,000",
    beds: "2B",
    baths: "2",
    address: "88 Queen Street E",
    occupancy: "2025-02",
    link: "https://www.homapp.ca/"
  },
];

const Listings = () => {
  const handleCardClick = (listing, e) => {
    // Prevent if click came from a button
    if (e.target.closest('button')) return;
    trackEvent("property_click", {
      listingKey: `assignment-${listing.id}`,
      listPrice: listing.price,
      address: listing.address,
      source: "assignment",
      path: window.location.pathname,
    });
    window.location.href = listing.link;
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mt-5 md:mt-10">
      {listings.map((listing) => (
        <div 
          key={listing.id}
          onClick={(e) => handleCardClick(listing, e)}
          className="min-w-0 cursor-pointer"
        >
          <PropertyCard 
            {...listing} 
            onButtonClick={(e) => e.stopPropagation()} // Prevent card click when buttons are clicked
          />
        </div>
      ))}
    </div>
  );
};

export default Listings;