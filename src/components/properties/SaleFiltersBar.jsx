import PropTypes from "prop-types";
import { useCallback, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { ListingFilterBar, ListingFilters } from "./ListingFilters";
import { FilterDrawer } from "./ListingResults";

/** Sale filters for the deal landing pages. */
const SaleFiltersBar = ({ filters, subtitle }) => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { hasCustomFilters, onReset, ...filterProps } = filters;

  return (
    <div className="deal-landing-filters">
      <ListingFilterBar {...filterProps} />
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] border border-[#d7dee6] bg-white px-3.5 text-sm font-semibold text-[#142333] shadow-[0_1px_2px_rgba(20,35,51,0.06)] transition-colors hover:bg-[#f8fafc] md:hidden"
      >
        <SlidersHorizontal className="h-4 w-4 text-[#2864a5]" aria-hidden="true" />
        Filters
      </button>
      <FilterDrawer
        open={open}
        onClose={close}
        subtitle={subtitle}
        onReset={hasCustomFilters ? onReset : undefined}
      >
        <ListingFilters {...filterProps} mobile />
      </FilterDrawer>
    </div>
  );
};

SaleFiltersBar.propTypes = {
  filters: PropTypes.object.isRequired,
  subtitle: PropTypes.string,
};

export default SaleFiltersBar;
