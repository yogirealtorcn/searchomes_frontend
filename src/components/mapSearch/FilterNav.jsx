import ListingDateDropdown from "./ListingDateDropdown";
import PropertyTypeDropdown from "./PropertyTypeDropdown";
import SaleLeaseSelector from "./SalesLeaseSelector";
import PriceRangeDropdown from "./PriceRangeDropdown";
import { useAuth } from "../../context/AuthContext";

const FilterNav = () => {
  const { hasAccess } = useAuth();

  return (
    <div className="mt-20 px-4 min-h-16 flex flex-wrap gap-2 items-center md:gap-4">
      <SaleLeaseSelector />
      <PropertyTypeDropdown />
      {hasAccess ? <PriceRangeDropdown /> : null}
      <ListingDateDropdown />
    </div>
  );
};

export default FilterNav;
