import React, { useCallback, useState } from "react";
import SearchResultsHeader from "../SmallComponent/SearchResultsHeader";
import { ListingFilterBar, ListingFilters } from "./ListingFilters";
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
  const [showFilters, setShowFilters] = useState(false);
  const closeFilters = useCallback(() => setShowFilters(false), []);
  const filterProps = {
    propertyType,
    status,
    priceRange,
    onPropertyTypeChange,
    onStatusChange,
    onPriceChange,
  };

  return (
    <div className="p-4 sm:p-6">
      <ListingFilterBar className="-mt-2" {...filterProps} />

      <FilterDrawer
        open={showFilters}
        onClose={closeFilters}
        subtitle={DEAL_LABELS[dealCategory]}
        onReset={hasCustomFilters ? onReset : undefined}
      >
        <ListingFilters {...filterProps} mobile />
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
