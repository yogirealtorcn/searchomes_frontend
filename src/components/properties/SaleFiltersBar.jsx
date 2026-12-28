import { useState } from "react";
import PriceRangeFilter from "../gated/PriceRangeFilter";

const SaleFilters = ({
  propertyType,
  status,
  priceRange,
  onPropertyTypeChange,
  onStatusChange,
  onPriceChange,
  mobile = false,
}) => (
  <>
    <div className={mobile ? "mb-4" : ""}>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {mobile ? "Property Type" : "Property type"}
      </label>
      <select
        className="w-full p-2 border border-gray-300 rounded-md"
        value={propertyType}
        onChange={(e) => onPropertyTypeChange(e.target.value)}
      >
        <option value="All">All</option>
        <option value="Residential">Residential</option>
        <option value="Commercial">Commercial</option>
      </select>
    </div>

    <div className={mobile ? "mb-4" : ""}>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Status
      </label>
      <select
        className="w-full p-2 border border-gray-300 rounded-md"
        value={status}
        onChange={(e) => onStatusChange(e.target.value)}
      >
        <option value="All">All</option>
        <option value="Active">Active</option>
        {mobile ? <option value="Pending">Pending</option> : null}
        <option value="Sold">Sold</option>
        <option value="Terminated">Terminated</option>
      </select>
    </div>

    <PriceRangeFilter
      priceRange={priceRange}
      onChange={onPriceChange}
      mobile={mobile}
    />
  </>
);

const SaleFiltersBar = ({
  propertyType,
  status,
  priceRange,
  onPropertyTypeChange,
  onStatusChange,
  onPriceChange,
}) => {
  const [showFilters, setShowFilters] = useState(false);

  return (
    <div className="p-4 sm:p-6 pb-0">
      <div className="md:flex hidden bg-white p-4 -mt-2 rounded-lg shadow-md mb-2">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SaleFilters
            propertyType={propertyType}
            status={status}
            priceRange={priceRange}
            onPropertyTypeChange={onPropertyTypeChange}
            onStatusChange={onStatusChange}
            onPriceChange={onPriceChange}
          />
        </div>
      </div>

      <div className="md:hidden fixed bottom-6 right-6 z-[99999]">
        <button
          type="button"
          onClick={() => setShowFilters(true)}
          className="bg-[#397DCD] text-white p-4 rounded-full shadow-lg hover:bg-[#24558F] transition-colors"
          aria-label="Open filters"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
            />
          </svg>
        </button>
      </div>

      <div
        className={`fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300 ${
          showFilters ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`absolute right-0 top-0 h-full w-4/5 max-w-sm bg-white shadow-xl transform transition-transform duration-300 ${
            showFilters ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="p-4 mt-24 h-full flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Filters</h2>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="text-gray-500 hover:text-gray-700"
                aria-label="Close filters"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="flex-grow overflow-y-auto">
              <SaleFilters
                propertyType={propertyType}
                status={status}
                priceRange={priceRange}
                onPropertyTypeChange={onPropertyTypeChange}
                onStatusChange={onStatusChange}
                onPriceChange={onPriceChange}
                mobile
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SaleFiltersBar;
