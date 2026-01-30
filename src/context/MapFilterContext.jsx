import { createContext, useState, useContext } from "react";

const MapFiltersContext = createContext(null);

export const MapFilterProvider = ({ children }) => {
  const [salesLeaseFilter, setSalesLeaseFilter] = useState("for sale");
  const [propertyType, setPropertyType] = useState([]);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(3800000);
  const [listingDateFilter, setListingDateFilter] = useState("all");

  return (
    <MapFiltersContext.Provider
      value={{
        salesLeaseFilter,
        setSalesLeaseFilter,
        propertyType,
        setPropertyType,
        minPrice,
        setMinPrice,
        maxPrice,
        setMaxPrice,
        listingDateFilter,
        setListingDateFilter,
      }}
    >
      {children}
    </MapFiltersContext.Provider>
  );
};

export const useMapFilter = () => useContext(MapFiltersContext);