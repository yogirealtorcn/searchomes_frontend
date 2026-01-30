import React from "react";

const PropertyCard = ({ image, price, beds, baths, address, type, time }) => {
  return (
    <div className="rounded-2xl shadow-lg overflow-hidden bg-white">
      <img src={image} alt={address} className="w-full h-48 object-cover" />
      <div className="p-4">
        <div className="text-orange-500 font-bold">{type}</div>
        <div className="text-xl font-semibold">{price}</div>
        <div className="text-gray-500 text-sm">
          {beds} Bed • {baths} Bath
        </div>
        <div className="text-gray-700">{address}</div>
        <div className="text-gray-400 text-xs">{time}</div>
      </div>
    </div>
  );
};

export default PropertyCard;
