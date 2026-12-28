import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

export const PRICE_FILTER_DELAY = 500;

export function useDebouncedValue(value, delay = PRICE_FILTER_DELAY) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * Loads the current page, and goes back to page 1 whenever a filter changes.
 * `filterKey` must be a string that changes with any filter used by `load`.
 */
export function useFilteredPageLoad({ page, setPage, filterKey, load }) {
  const lastFilterKey = useRef(filterKey);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (lastFilterKey.current !== filterKey) {
      lastFilterKey.current = filterKey;
      if (page !== 1) {
        setPage(1);
        return;
      }
    }
    loadRef.current(page);
  }, [page, filterKey, setPage]);
}

const DEFAULTS = { propertyType: "Residential", status: "Active" };

/** Local filters for the deal landing pages. */
export function useLandingFilters() {
  const [propertyType, setPropertyType] = useState(DEFAULTS.propertyType);
  const [status, setStatus] = useState(DEFAULTS.status);
  const [priceRange, setPriceRange] = useState({ min: "", max: "" });
  const debouncedPriceRange = useDebouncedValue(priceRange);

  const hasCustomFilters =
    propertyType !== DEFAULTS.propertyType ||
    status !== DEFAULTS.status ||
    Boolean(priceRange.min || priceRange.max);

  return {
    propertyType,
    status,
    debouncedPriceRange,
    filters: {
      propertyType,
      status,
      priceRange,
      onPropertyTypeChange: setPropertyType,
      onStatusChange: setStatus,
      onPriceChange: (e, type) => {
        const { value } = e.target;
        setPriceRange((prev) => ({ ...prev, [type]: value }));
      },
      hasCustomFilters,
      onReset: () => {
        setPropertyType(DEFAULTS.propertyType);
        setStatus(DEFAULTS.status);
        setPriceRange({ min: "", max: "" });
      },
    },
  };
}

/** URL-backed filters for the property deal pages, applied as they change. */
export function useDealFilters(hasAccess) {
  const [searchParams, setSearchParams] = useSearchParams();
  const propertyType = searchParams.get("propertyType") || DEFAULTS.propertyType;
  const status = searchParams.get("status") || DEFAULTS.status;
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const [priceRange, setPriceRange] = useState({ min: minPrice, max: maxPrice });

  const updateParams = (changes) => {
    // Read the live URL so back-to-back changes build on each other.
    const next = new URLSearchParams(window.location.search);
    Object.entries(changes).forEach(([key, value]) => {
      if (value && value !== DEFAULTS[key]) next.set(key, value);
      else next.delete(key);
    });
    next.delete("page");
    setSearchParams(next, { replace: true });
  };
  const updateRef = useRef(updateParams);
  updateRef.current = updateParams;

  // Keep the inputs in step with back/forward navigation.
  useEffect(() => {
    setPriceRange({ min: minPrice, max: maxPrice });
  }, [minPrice, maxPrice]);

  useEffect(() => {
    if (!hasAccess) return undefined;
    if (priceRange.min === minPrice && priceRange.max === maxPrice) return undefined;
    const timer = setTimeout(() => {
      updateRef.current({ minPrice: priceRange.min, maxPrice: priceRange.max });
    }, PRICE_FILTER_DELAY);
    return () => clearTimeout(timer);
  }, [priceRange, minPrice, maxPrice, hasAccess]);

  return {
    searchParams,
    setSearchParams,
    propertyType,
    status,
    minPrice,
    maxPrice,
    priceRange,
    setPropertyType: (value) => updateParams({ propertyType: value }),
    setStatus: (value) => updateParams({ status: value }),
    hasCustomFilters: Boolean(
      searchParams.get("city") ||
        searchParams.get("location") ||
        propertyType !== DEFAULTS.propertyType ||
        status !== DEFAULTS.status ||
        minPrice ||
        maxPrice ||
        priceRange.min ||
        priceRange.max
    ),
    resetFilters: () => {
      setPriceRange({ min: "", max: "" });
      updateParams({
        city: "",
        location: "",
        propertyType: "",
        status: "",
        minPrice: "",
        maxPrice: "",
      });
    },
    handlePriceChange: (e, type) => {
      const { value } = e.target;
      setPriceRange((prev) => ({ ...prev, [type]: value }));
    },
  };
}
