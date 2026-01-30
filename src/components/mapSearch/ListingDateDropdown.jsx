import { useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { useMapFilter } from "../../context/MapFilterContext";

export default function ListingDateDropdown() {
  const { listingDateFilter, setListingDateFilter } = useMapFilter();
  const [isOpen, setIsOpen] = useState(false);

  // Listing date options
  const listingOptions = [
    { label: "Last 1 day", value: "1" },
    { label: "Last 3 days", value: "3" },
    { label: "Last 7 days", value: "7" },
    { label: "Last 30 days", value: "30" },
    { label: "Last 90 days", value: "90" },
    { label: "Listing date - All", value: "all" },
    { label: "More than 15 days", value: "more15" },
    { label: "More than 30 days", value: "more30" },
    { label: "More than 60 days", value: "more60" },
    { label: "More than 90 days", value: "more90" },
  ];

  return (
    <div className="relative w-48">
      {/* Dropdown Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center text-gray-700 font-medium py-2 px-4 bg-white rounded-lg shadow-md border"
      >
        {listingOptions.find((opt) => opt.value === listingDateFilter)?.label ||
          "All"}
        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 bg-white shadow-lg rounded-lg p-3 w-full z-10 border">
          {listingOptions.map((option) => (
            <label
              key={option.value}
              className="flex items-center space-x-2 py-1 cursor-pointer"
            >
              <input
                type="radio"
                name="listingDate"
                value={option.value}
                checked={listingDateFilter === option.value}
                onChange={() => {
                  setListingDateFilter(option.value);
                  setIsOpen(false); // Close dropdown after selection
                }}
                className="form-radio text-teal-500"
              />
              <span
                className={
                  listingDateFilter === option.value
                    ? "text-teal-500 font-medium"
                    : "text-gray-700"
                }
              >
                {option.label}
              </span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
