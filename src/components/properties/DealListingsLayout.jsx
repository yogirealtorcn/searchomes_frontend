import React, { useCallback, useId, useState } from "react";
import { useNavigate } from "react-router-dom";
import SearchResultsHeader from "../SmallComponent/SearchResultsHeader";
import PriceRangeFilter from "../gated/PriceRangeFilter";
import PropertyCard from "./abra/PropertyCard";
import {
  FilterDrawer,
  ListingPagination,
  ListingSkeletonGrid,
  ListingState,
  ListingToolbar,
} from "./ListingResults";

const DEAL_LABELS = {
  power_of_sale: "Power of Sale & Bank-Owned",
  estate: "Estate Sales",
  off_market: "Off-Market",
};

const DEAL_PATHS = {
  "": "/sale/all",
  power_of_sale: "/power-of-sale/all",
  estate: "/estate-sales/all",
  off_market: "/off-market/all",
};

const DealFilters = ({
  propertyType,
  status,
  dealCategory,
  priceRange,
  onPropertyTypeChange,
  onStatusChange,
  onDealChange,
  onPriceChange,
  showDealFilter = true,
  mobile = false,
}) => {
  const id = useId();
  return (
  <>
    <div className={mobile ? "mb-4" : ""}>
      <label htmlFor={`${id}-type`} className="block text-sm font-medium text-gray-700 mb-1">
        {mobile ? "Property Type" : "Property type"}
      </label>
      <select
        id={`${id}-type`}
        className="w-full p-2 border border-gray-300 rounded-md"
        value={propertyType}
        onChange={(e) => onPropertyTypeChange(e.target.value)}
      >
        <option value="All">All</option>
        <option value="Residential">Residential</option>
        <option value="Commercial">Commercial</option>
      </select>
    </div>

    <div className={mobile ? "mb-4" : ""}>
      <label htmlFor={`${id}-status`} className="block text-sm font-medium text-gray-700 mb-1">
        Status
      </label>
      <select
        id={`${id}-status`}
        className="w-full p-2 border border-gray-300 rounded-md"
        value={status}
        onChange={(e) => onStatusChange(e.target.value)}
      >
        <option value="All">All</option>
        <option value="Active">Active</option>
        <option value="Sold">Sold</option>
        <option value="Terminated">Terminated</option>
      </select>
    </div>

    {showDealFilter ? (
      <div className={mobile ? "mb-4" : ""}>
        <label htmlFor={`${id}-deal`} className="block text-sm font-medium text-gray-700 mb-1">
          Property deals
        </label>
        <select
          id={`${id}-deal`}
          className="w-full p-2 border border-gray-300 rounded-md"
          value={dealCategory}
          onChange={(e) => onDealChange(e.target.value)}
        >
          <option value="">All listings</option>
          <option value="power_of_sale">Power of Sale &amp; Bank-Owned</option>
          <option value="estate">Estate Sales</option>
          <option value="off_market">Off-Market</option>
        </select>
      </div>
    ) : null}

    <PriceRangeFilter
      priceRange={priceRange}
      onChange={onPriceChange}
      mobile={mobile}
    />
  </>
  );
};

const DealListingsLayout = ({
  count = 0,
  location = "",
  listingLabel,
  listingLabelSingular,
  dealCategory,
  propertyType,
  status,
  priceRange,
  onPropertyTypeChange,
  onStatusChange,
  onPriceChange,
  showDealFilter = true,
  listings = [],
  media = {},
  loading = false,
  error = "",
  emptyMessage = "No properties found matching your search.",
  page = 1,
  hasMore = false,
  onPrev,
  onNext,
  onCardClick,
  onRetry,
  onReset,
  hasCustomFilters = false,
  emptyTitle,
  emptyAction,
  mediaPending = false,
}) => {
  const navigate = useNavigate();
  const [showFilters, setShowFilters] = useState(false);
  const closeFilters = useCallback(() => setShowFilters(false), []);

  const handleDealChange = (value) => {
    const path = DEAL_PATHS[value] || "/sale/all";
    if (value === dealCategory) return;
    navigate(path);
  };

  return (
    <div className="p-4 sm:p-6">
      <div className="md:flex hidden bg-white p-4 -mt-2 rounded-lg shadow-md mb-2">
        <div className={`grid grid-cols-1 gap-4 ${showDealFilter ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
          <DealFilters
            propertyType={propertyType}
            status={status}
            dealCategory={dealCategory}
            priceRange={priceRange}
            onPropertyTypeChange={onPropertyTypeChange}
            onStatusChange={onStatusChange}
            onDealChange={handleDealChange}
            onPriceChange={onPriceChange}
            showDealFilter={showDealFilter}
          />
        </div>
      </div>

      <FilterDrawer
        open={showFilters}
        onClose={closeFilters}
        subtitle={DEAL_LABELS[dealCategory]}
        onReset={hasCustomFilters ? onReset : undefined}
      >
        <DealFilters
          propertyType={propertyType}
          status={status}
          dealCategory={dealCategory}
          priceRange={priceRange}
          onPropertyTypeChange={onPropertyTypeChange}
          onStatusChange={onStatusChange}
          onDealChange={handleDealChange}
          onPriceChange={onPriceChange}
          showDealFilter={showDealFilter}
          mobile
        />
      </FilterDrawer>

      <ListingToolbar onOpenFilters={() => setShowFilters(true)} filtersOpen={showFilters}>
        <SearchResultsHeader
          count={loading || error ? null : count}
          loading={loading}
          showLabel
          location={location}
          listingLabel={listingLabel}
          listingLabelSingular={listingLabelSingular}
        />
      </ListingToolbar>

      {loading ? <ListingSkeletonGrid /> : null}
      {!loading && error ? (
        <ListingState
          tone="error"
          message="Check your connection and try again."
          actionLabel={onRetry ? "Try again" : undefined}
          onAction={onRetry}
        />
      ) : null}
      {!loading && !error && listings.length === 0 ? (
        <ListingState
          title={emptyTitle}
          message={emptyMessage}
          actionLabel={hasCustomFilters && onReset ? "Reset filters" : emptyAction?.label}
          onAction={hasCustomFilters && onReset ? onReset : undefined}
          actionTo={hasCustomFilters && onReset ? undefined : emptyAction?.to}
        />
      ) : null}

      {!loading && !error && listings.length > 0 ? (
        <div className="listing-grid">
          {listings.map((property) => {
            const listingKey = property.ListingKey;
            const imageUrl =
              media[listingKey] || property.MediaURL || property.thumbnailUrl || "";
            return (
              <PropertyCard
                key={listingKey}
                property={property}
                imageUrl={imageUrl}
                imageLoading={mediaPending && !imageUrl}
                onClick={onCardClick}
                badge={
                  property.classificationCategory
                    ? {
                        category: property.classificationCategory,
                        label: property.classificationLabel,
                      }
                    : undefined
                }
                timestamp={
                  property.ModificationTimestamp ||
                  property.createdAt ||
                  property.updatedAt
                }
              />
            );
          })}
        </div>
      ) : null}

      {listings.length > 0 ? (
        <ListingPagination
          page={page}
          hasMore={hasMore}
          loading={loading}
          onPrev={onPrev}
          onNext={onNext}
        />
      ) : null}
    </div>
  );
};

export default DealListingsLayout;
