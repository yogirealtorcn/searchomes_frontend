import React, { useId } from "react";
import { useAuth } from "../../context/AuthContext";

/**
 * Price min/max inputs — only rendered when the user has full listing access.
 */
const PriceRangeFilter = ({
  priceRange,
  onChange,
  className = "",
  mobile = false,
  example = "$500,000",
  aligned = false,
}) => {
  const { hasAccess } = useAuth();
  const id = useId();
  if (!hasAccess) return null;

  if (aligned && !mobile) {
    return (
      <fieldset className={`min-w-0 ${className}`}>
        <legend className="listing-filter-label">Price Range</legend>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            aria-label="Minimum price"
            placeholder="Min"
            className="listing-filter-control flex-1"
            value={priceRange?.min ?? ""}
            onChange={(e) => onChange(e, "min")}
            min="0"
            step="10000"
          />
          <span className="text-[#697586]" aria-hidden="true">–</span>
          <input
            type="number"
            inputMode="numeric"
            aria-label="Maximum price"
            placeholder="Max"
            className="listing-filter-control flex-1"
            value={priceRange?.max ?? ""}
            onChange={(e) => onChange(e, "max")}
            min={priceRange?.min || 0}
            step="10000"
          />
        </div>
      </fieldset>
    );
  }

  const inputClass = `w-full min-w-0 p-2 border border-gray-300 rounded-md ${mobile ? "min-h-11 text-base" : ""}`;

  return (
    <fieldset className={`min-w-0 ${mobile ? `mb-4 ${className}` : className}`}>
      <legend className={aligned ? "listing-filter-label" : "block text-sm font-medium text-gray-700 mb-1"}>
        Price Range
      </legend>
      <div className={mobile ? "grid grid-cols-2 gap-3" : "flex items-end gap-2"}>
        <div className="min-w-0 flex-1">
          <label htmlFor={`${id}-min`} className="mb-1 block text-xs font-medium text-gray-600">
            Min
          </label>
          <input
            id={`${id}-min`}
            type="number"
            inputMode="numeric"
            placeholder="Any"
            className={inputClass}
            value={priceRange?.min ?? ""}
            onChange={(e) => onChange(e, "min")}
            min={mobile ? "0" : undefined}
            step="10000"
            aria-describedby={mobile ? `${id}-help` : undefined}
          />
        </div>
        {mobile ? null : <span className="flex h-10 items-center" aria-hidden="true">-</span>}
        <div className="min-w-0 flex-1">
          <label htmlFor={`${id}-max`} className="mb-1 block text-xs font-medium text-gray-600">
            Max
          </label>
          <input
            id={`${id}-max`}
            type="number"
            inputMode="numeric"
            placeholder="Any"
            className={inputClass}
            value={priceRange?.max ?? ""}
            onChange={(e) => onChange(e, "max")}
            min={priceRange?.min || undefined}
            step="10000"
          />
        </div>
      </div>
      {mobile ? (
        <p id={`${id}-help`} className="mt-2 text-xs leading-5 text-[#697586]">
          Enter whole dollars, for example {example}.
        </p>
      ) : null}
    </fieldset>
  );
};

/** Build OData ListPrice clauses from a { min, max } range. */
export function appendPriceRangeFilter(filterParts, priceRange, hasAccess) {
  if (!hasAccess || !priceRange) return;
  const min =
    priceRange.min !== "" && priceRange.min != null
      ? parseInt(priceRange.min, 10)
      : NaN;
  const max =
    priceRange.max !== "" && priceRange.max != null
      ? parseInt(priceRange.max, 10)
      : NaN;

  if (!Number.isNaN(min) && !Number.isNaN(max)) {
    filterParts.push(`ListPrice ge ${min} and ListPrice le ${max}`);
  } else if (!Number.isNaN(min)) {
    filterParts.push(`ListPrice ge ${min}`);
  } else if (!Number.isNaN(max)) {
    filterParts.push(`ListPrice le ${max}`);
  }
}

export default PriceRangeFilter;
