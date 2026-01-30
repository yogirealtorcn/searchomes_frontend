import React from "react";

const locations = [
  "Downtown",
  "North York",
  "Etobicoke",
  "Scarborough",
  "Markham",
  "Mississauga",
  "Oakville",
  "Brampton",
  "Barrie",
  "Waterloo",
  "Montreal",
  "Ottawa",
];

const LocationTags = () => (
  <div className="flex flex-wrap justify-center gap-3 my-5 text-sm text-gray-600">
    {locations.map((location, index) => (
      <span key={index} className="cursor-pointer hover:text-black">
        {location}
      </span>
    ))}
  </div>
);

export default LocationTags;
