import React from "react";

const PropertyCard = ({ image, price, beds, baths, address, occupancy }) => (
  <div className="bg-white rounded-xl shadow-md overflow-hidden w-full sm:max-w-xs">
    <img src={image} alt="Property" className="w-full h-56 object-cover" />
    <div className="p-4">
      <h3 className="text-xl font-bold">{price}</h3>
      <p className="text-sm text-gray-600">
        {beds}B • {baths} Baths • Townhouse
      </p>
      <p className="text-sm text-gray-500">{address}</p>
      <p className="text-xs text-gray-400">Occupancy - {occupancy}</p>
    </div>
  </div>
);

export default PropertyCard;
