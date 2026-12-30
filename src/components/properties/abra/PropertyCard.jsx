import PropTypes from "prop-types";
import { forwardRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import TimeDisplay from "../../SmallComponent/TimeDisplay";
import PropertyViewCount from "../../SmallComponent/PropertyViewCount";
import GatedAddress from "../../gated/GatedAddress";
import GatedPrice from "../../gated/GatedPrice";
import ClassificationBadge from "../../classification/ClassificationBadge";
import { listingBathrooms, listingBedrooms } from "../../../utils/listingCounts";
import { getListingTimestamp } from "../../../utils/fakeViewCount";
import { listingStatusClassName, listingStatusLabel } from "../../../utils/listingStatus";
import PropertyImage from "./PropertyImage";

const listingFacts = (property, { showArea = true } = {}) => {
  const beds = listingBedrooms(property);
  const baths = listingBathrooms(property);
  const facts = [];
  if (beds !== "N/A") facts.push(`${beds} Bed`);
  if (baths !== "N/A") facts.push(`${baths} Bath`);
  const area = property?.LivingArea;
  if (showArea && area != null && area !== "" && Number(area) !== 0) {
    const numeric = Number(area);
    facts.push(`${Number.isFinite(numeric) ? numeric.toLocaleString("en-CA") : area} Sqft.`);
  }
  return facts;
};

const photoControl =
  "absolute top-1/2 z-[1] flex h-11 w-11 -translate-y-1/2 items-center justify-center text-white";

/** Shared listing card for sale, lease, deal and search results. */
const PropertyCard = forwardRef(function PropertyCard(
  {
    property,
    imageUrl,
    imageLoading = false,
    onClick,
    badge,
    typeLabel,
    showTime = true,
    showCounty = true,
    showArea = true,
    priceExtra,
    onPrevImage,
    onNextImage,
    photoProps,
    className = "",
  },
  ref
) {
  const facts = listingFacts(property, { showArea });
  const category = badge?.category;
  const categoryLabel = badge?.label;
  const time = getListingTimestamp(property);
  const type = typeLabel && typeLabel !== "N/A" ? typeLabel : "";
  const status = listingStatusLabel(property);

  return (
    <div
      ref={ref}
      data-listing-key={property.ListingKey}
      className={`deal-property-card listing-card flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-md transition-shadow duration-300 hover:shadow-lg ${className}`}
      tabIndex={0}
      onClick={() => onClick?.(property)}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onClick?.(property);
        }
      }}
    >
      <div className="deal-property-photo listing-photo relative w-full shrink-0 overflow-hidden bg-gray-100" {...photoProps}>
        <PropertyImage src={imageUrl} loading={imageLoading} />
        {status ? (
          <span className={`${listingStatusClassName(property)} absolute left-2 top-2 z-[1]`}>{status}</span>
        ) : null}
        {category ? (
          <div className={`absolute left-2 max-w-[calc(100%-1rem)] ${status ? "top-8" : "top-2"}`}>
            <ClassificationBadge category={category} label={categoryLabel} />
          </div>
        ) : null}
        {onPrevImage && onNextImage ? (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              className={`${photoControl} left-0`}
              onClick={(event) => {
                event.stopPropagation();
                onPrevImage();
              }}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/50">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
            <button
              type="button"
              aria-label="Next photo"
              className={`${photoControl} right-0`}
              onClick={(event) => {
                event.stopPropagation();
                onNextImage();
              }}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/50">
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </>
        ) : null}
        <div className="pointer-events-none absolute inset-x-2 bottom-2 flex flex-wrap items-end gap-1">
          {type ? <span className="listing-badge">{type}</span> : null}
          {showTime && time ? <TimeDisplay timestamp={time} /> : null}
        </div>
      </div>

      <div className="deal-property-details listing-details flex-1 space-y-2 p-3 sm:p-4">
        <div className="min-w-0">
          <GatedPrice
            price={property.ListPrice}
            property={property}
            className="listing-price font-semibold text-black"
          />
          {priceExtra}
        </div>
        <PropertyViewCount property={property} listedAt={time} className="mt-0.5" />
        {facts.length ? (
          <p className="text-sm leading-5 text-gray-700">{facts.join(" • ")}</p>
        ) : null}
        <GatedAddress
          address={property.UnparsedAddress}
          publicAddress={property.publicAddress}
          county={showCounty ? property.CountyOrParish : undefined}
          property={property}
          className="text-sm leading-5 text-gray-500"
        />
      </div>
    </div>
  );
});

PropertyCard.propTypes = {
  property: PropTypes.object.isRequired,
  imageUrl: PropTypes.string,
  imageLoading: PropTypes.bool,
  onClick: PropTypes.func,
  badge: PropTypes.shape({ category: PropTypes.string, label: PropTypes.string }),
  typeLabel: PropTypes.string,
  showTime: PropTypes.bool,
  showCounty: PropTypes.bool,
  showArea: PropTypes.bool,
  priceExtra: PropTypes.node,
  onPrevImage: PropTypes.func,
  onNextImage: PropTypes.func,
  photoProps: PropTypes.object,
  className: PropTypes.string,
};

export default PropertyCard;
