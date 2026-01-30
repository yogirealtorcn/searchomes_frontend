import { useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { useMapFilter } from "../../context/MapFilterContext";

export default function PropertyTypeDropdown() {
  const { propertyType, setPropertyType } = useMapFilter();
  const [isOpen, setIsOpen] = useState(false);

  const propertyTypes = [
    "Detached",
    "Semi-Detached",
    "Freehold Townhouse",
    "Condo Townhouse",
    "Condo Apt",
    "Link",
    "Multiplex",
    "Vacant Land",
    "Other",
  ];

  const isAllSelected = propertyType.length === propertyTypes.length;
  const selectedLabel =
    isAllSelected || propertyType.length === 0
      ? "All property types"
      : propertyType.join(", ");

  const toggleSelection = (type) => {
    setPropertyType((prev) =>
      prev.includes(type)
        ? prev.filter((item) => item !== type)
        : [...prev, type]
    );
  };

  const toggleAll = () => {
    setPropertyType(isAllSelected ? [] : [...propertyTypes]);
  };

  return (
    <div className="relative w-64">
      {/* Dropdown Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-gray-700 font-medium py-2 px-4 rounded-lg flex justify-between items-center shadow-md border"
      >
        <span className="truncate">{selectedLabel}</span>
        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full z-20 left-0 mt-2 bg-white shadow-lg rounded-lg p-4 w-full">
          <p className="font-medium mb-2">Property Type</p>

          {/* "All property types" Checkbox */}
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isAllSelected}
              onChange={toggleAll}
              className="hidden"
            />
            <div
              onClick={toggleAll}
              className={`w-5 h-5 border-2 rounded-md flex items-center justify-center ${
                isAllSelected
                  ? "bg-teal-500 border-teal-500"
                  : "border-teal-500"
              }`}
            >
              {isAllSelected && <span className="text-white font-bold">✓</span>}
            </div>
            <span className="text-teal-500 font-medium">
              All property types
            </span>
          </label>

          {/* Individual Property Type Checkboxes */}
          {propertyTypes.map((type) => (
            <label
              key={type}
              className="flex items-center space-x-2 cursor-pointer mt-2"
            >
              <input
                type="checkbox"
                checked={propertyType.includes(type)}
                onChange={() => toggleSelection(type)}
                className="hidden"
              />
              <div
                onClick={() => toggleSelection(type)}
                className={`w-5 h-5 border-2 rounded-md flex items-center justify-center ${
                  propertyType.includes(type)
                    ? "bg-teal-500 border-teal-500"
                    : "border-teal-500"
                }`}
              >
                {propertyType.includes(type) && (
                  <span className="text-white font-bold">✓</span>
                )}
              </div>
              <span className="text-gray-700 font-medium">{type}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
