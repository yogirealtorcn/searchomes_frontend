import { useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { useMapFilter } from "../../context/MapFilterContext";

export default function SaleLeaseSelector() {
  const { salesLeaseFilter, setSalesLeaseFilter } = useMapFilter();
  const [isOpen, setIsOpen] = useState(false);

  function handleChange(value) {
    setSalesLeaseFilter(value);
    setIsOpen(false);
  }
  return (
    <div className="relative w-40">
      {/* Dropdown Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-gray-600 font-medium py-2 px-4 rounded-lg flex justify-between items-center shadow-md"
      >
        {salesLeaseFilter}
        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {/* Dropdown Options */}
      {isOpen && (
        <div className="absolute top-full z-20 left-0 mt-2 bg-white shadow-lg rounded-lg p-4 w-full">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="radio"
              name="saleType"
              value="For Sale"
              checked={salesLeaseFilter === "For Sale"}
              onChange={() => handleChange("For Sale")}
              className="hidden"
            />
            <div
              className={`w-5 h-5 border-2 rounded-full flex items-center justify-center ${
                salesLeaseFilter === "For Sale"
                  ? "border-teal-500"
                  : "border-gray-400"
              }`}
            >
              {salesLeaseFilter === "For Sale" && (
                <div className="w-3 h-3 bg-teal-500 rounded-full"></div>
              )}
            </div>
            <span className="text-teal-500 font-medium">For Sale</span>
          </label>

          <label className="flex items-center space-x-2 cursor-pointer mt-2">
            <input
              type="radio"
              name="saleType"
              value="For Lease"
              checked={salesLeaseFilter === "For Lease"}
              onChange={() => handleChange("For Lease")}
              className="hidden"
            />
            <div
              className={`w-5 h-5 border-2 rounded-full flex items-center justify-center ${
                salesLeaseFilter === "For Lease"
                  ? "border-teal-500"
                  : "border-gray-400"
              }`}
            >
              {salesLeaseFilter === "For Lease" && (
                <div className="w-3 h-3 bg-teal-500 rounded-full"></div>
              )}
            </div>
            <span className="text-gray-700 font-medium">For Lease</span>
          </label>
        </div>
      )}
    </div>
  );
}
