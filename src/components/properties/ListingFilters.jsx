import PropTypes from "prop-types";
import { useId } from "react";
import PriceRangeFilter from "../gated/PriceRangeFilter";

const PROPERTY_TYPES = ["All", "Residential", "Commercial"];
const STATUSES = ["All", "Active", "Sold", "Terminated"];

const FilterSelect = ({ label, value, options, onChange, mobile }) => {
  const id = useId();
  return (
    <div className={mobile ? "mb-4" : "min-w-0"}>
      <label htmlFor={id} className="listing-filter-label">
        {label}
      </label>
      <select
        id={id}
        className="listing-filter-control"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
};

/** Shared listing filters for sale, lease, and deal pages. */
export const ListingFilters = ({
  propertyType,
  status,
  priceRange,
  onPropertyTypeChange,
  onStatusChange,
  onPriceChange,
  priceExample,
  mobile = false,
}) => (
  <>
    <FilterSelect
      label="Property type"
      value={propertyType}
      options={PROPERTY_TYPES}
      onChange={onPropertyTypeChange}
      mobile={mobile}
    />
    {onStatusChange ? (
      <FilterSelect
        label="Status"
        value={status}
        options={STATUSES}
        onChange={onStatusChange}
        mobile={mobile}
      />
    ) : null}
    <PriceRangeFilter
      priceRange={priceRange}
      onChange={onPriceChange}
      example={priceExample}
      mobile={mobile}
      aligned
    />
  </>
);

export const ListingFilterBar = ({ className = "", ...filters }) => (
  <div className={`listing-filter-bar ${className}`}>
    <ListingFilters {...filters} />
  </div>
);

FilterSelect.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string,
  options: PropTypes.arrayOf(PropTypes.string).isRequired,
  onChange: PropTypes.func.isRequired,
  mobile: PropTypes.bool,
};

const filterPropTypes = {
  propertyType: PropTypes.string,
  status: PropTypes.string,
  priceRange: PropTypes.object,
  onPropertyTypeChange: PropTypes.func.isRequired,
  onStatusChange: PropTypes.func,
  onPriceChange: PropTypes.func.isRequired,
  priceExample: PropTypes.string,
};

ListingFilters.propTypes = { ...filterPropTypes, mobile: PropTypes.bool };
ListingFilterBar.propTypes = { ...filterPropTypes, className: PropTypes.string };
