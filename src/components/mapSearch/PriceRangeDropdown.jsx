import { useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { useMapFilter } from "../../context/MapFilterContext";

export default function PriceRangeDropdown() {
  const { minPrice, setMinPrice, maxPrice, setMaxPrice } = useMapFilter();
  const [isOpen, setIsOpen] = useState(false);

  const priceMarks = [0, 450000, 850000, 1800000, 3800000];

  const formatPrice = (price) =>
    price >= 1000000 ? `$${price / 1000000}M` : `$${price / 1000}K`;

  const handleMinChange = (e) => {
    const value = parseInt(e.target.value);
    if (value < maxPrice) setMinPrice(value);
  };

  const handleMaxChange = (e) => {
    const value = parseInt(e.target.value);
    if (value > minPrice) setMaxPrice(value);
  };

  return (
    <div className="relative w-64">
      {/* Dropdown Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-gray-600 font-medium py-2 px-4 rounded-lg flex justify-between items-center shadow-md bg-white"
      >
        {formatPrice(minPrice)} - {formatPrice(maxPrice)}
        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 bg-white shadow-lg rounded-lg p-4 w-full z-10">
          <p className="font-medium mb-2">Price</p>
          <p className="text-gray-600 text-sm">
            {formatPrice(minPrice)} - {formatPrice(maxPrice)}
          </p>

          {/* Price Range Slider */}
          <div className="relative mt-4">
            {/* Min Price Slider */}
            <input
              type="range"
              min="0"
              max="3800000"
              step="10000"
              value={minPrice}
              onChange={handleMinChange}
              className="absolute w-full h-1 bg-transparent z-10 cursor-pointer"
              style={{ top: "-10px" }}
            />

            {/* Max Price Slider */}
            <input
              type="range"
              min="0"
              max="3800000"
              step="10000"
              value={maxPrice}
              onChange={handleMaxChange}
              className="absolute w-full h-1 bg-transparent z-10 cursor-pointer"
              style={{ top: "-10px" }}
            />

            {/* Slider Track */}
            <div className="relative w-full h-1 bg-gray-300 rounded-full">
              <div
                className="absolute h-1 bg-teal-500 rounded-full"
                style={{
                  left: `${(minPrice / 3800000) * 100}%`,
                  width: `${((maxPrice - minPrice) / 3800000) * 100}%`,
                }}
              />
            </div>

            {/* Min Handle */}
            <div
              className="absolute top-[-6px] w-4 h-4 bg-white border-2 border-teal-500 rounded-full cursor-pointer"
              style={{
                left: `${(minPrice / 3800000) * 100}%`,
                transform: "translate(-50%, 0)",
              }}
            />

            {/* Max Handle */}
            <div
              className="absolute top-[-6px] w-4 h-4 bg-white border-2 border-teal-500 rounded-full cursor-pointer"
              style={{
                left: `${(maxPrice / 3800000) * 100}%`,
                transform: "translate(-50%, 0)",
              }}
            />
          </div>

          {/* Price Labels */}
          <div className="flex justify-between mt-3 text-xs text-gray-600">
            {priceMarks.map((price, index) => (
              <span key={index}>{formatPrice(price)}</span>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between mt-4">
            <button
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 border border-teal-500 text-teal-500 rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 bg-teal-500 text-white rounded-lg"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
