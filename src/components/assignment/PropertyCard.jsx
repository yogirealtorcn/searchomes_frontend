import React from "react";
import PropertyImage from "../properties/abra/PropertyImage";

const formatBeds = (beds) => {
  const match = String(beds || "").match(/^(\d+)B?(\+D)?$/i);
  if (!match) return beds;
  return `${match[1]} Bed${match[2] ? " + Den" : ""}`;
};

const formatBaths = (baths) => `${baths} ${Number(baths) === 1 ? "Bath" : "Baths"}`;

const formatOccupancy = (value) => {
  const match = String(value || "").match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
  if (!match) return value;
  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day || 1));
  return date.toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    ...(day ? { day: "numeric" } : {}),
  });
};

const PropertyCard = ({ image, price, beds, baths, address, occupancy }) => (
  <article className="h-full bg-white rounded-xl shadow-md overflow-hidden w-full">
    <div className="aspect-[4/3] w-full bg-gray-100">
      <PropertyImage src={image} alt={address || "Property"} />
    </div>
    <div className="p-4">
      <h2 className="text-xl font-bold text-[#142333]">{price}</h2>
      <p className="mt-1 text-sm text-gray-700">
        {formatBeds(beds)} • {formatBaths(baths)} • Townhouse
      </p>
      <p className="mt-1 break-words text-sm text-gray-600">{address}</p>
      <p className="mt-2 text-sm text-gray-600">Occupancy: {formatOccupancy(occupancy)}</p>
    </div>
  </article>
);

export default PropertyCard;
