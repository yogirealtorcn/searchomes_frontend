import ListingDateDropdown from "./ListingDateDropdown";
import PriceRangeDropdown from "./PriceRangeDropdown";
import PropertyTypeDropdown from "./PropertyTypeDropdown";
import SaleLeaseSelector from "./SalesLeaseSelector";

const FilterNav = () => {
  return (
    <div className="mt-20 px-2 h-16 flex space-x-4 items-center ">
      <SaleLeaseSelector />
      <PropertyTypeDropdown />
      <PriceRangeDropdown />
      <ListingDateDropdown />
    </div>
  );
};

export default FilterNav;
