import React, { useMemo } from "react";
import { Eye } from "lucide-react";
import {
  getFakeViewCount,
  getListingTimestamp,
} from "../../utils/fakeViewCount";

/**
 * "12,450 people viewed this property"
 * Stable fake count from ListingKey + listing age.
 */
const PropertyViewCount = ({
  listingKey,
  listedAt,
  property,
  className = "",
  size = "sm",
}) => {
  const key = listingKey ?? property?.ListingKey;
  const at = listedAt ?? getListingTimestamp(property);

  const count = useMemo(() => getFakeViewCount(key, at), [key, at]);

  if (count == null) return null;

  const textSize =
    size === "lg" ? "text-sm sm:text-base" : size === "md" ? "text-xs sm:text-sm" : "text-xs";
  const iconSize = size === "lg" ? "h-4 w-4" : "h-3 w-3";

  return (
    <p
      className={`inline-flex items-center gap-1.5 text-gray-500 ${textSize} ${className}`}
    >
      <Eye className={`${iconSize} flex-shrink-0 text-[#24558F]`} strokeWidth={2.25} />
      <span>
        <span className="font-semibold text-gray-700">
          {count.toLocaleString()}
        </span>{" "}
        people viewed this property
      </span>
    </p>
  );
};

export default PropertyViewCount;
