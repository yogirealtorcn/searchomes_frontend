import { useEffect, useReducer } from "react";
import PropTypes from "prop-types";
import { Eye } from "lucide-react";
import {
  getFakeViewCount,
  getListingTimestamp,
  MS_PER_DAY,
  MS_PER_HOUR,
} from "../../utils/fakeViewCount";

const PropertyViewCount = ({
  listingKey,
  listedAt,
  property,
  className = "",
  size = "sm",
}) => {
  const key = listingKey ?? property?.ListingKey;
  const at = listedAt ?? getListingTimestamp(property);

  const [tick, refresh] = useReducer((value) => value + 1, 0);
  const count = getFakeViewCount(key, at);

  // Keep an open card in sync with the next change in its listing age.
  useEffect(() => {
    if (key == null || at == null) return;
    const start = new Date(at).getTime();
    if (!Number.isFinite(start)) return;
    const elapsed = Date.now() - start;
    const step = elapsed < MS_PER_DAY ? MS_PER_HOUR : MS_PER_DAY;
    const delay = elapsed < 0 ? Math.min(-elapsed, MS_PER_DAY) : step - (elapsed % step);
    const timer = setTimeout(refresh, delay);
    return () => clearTimeout(timer);
  }, [key, at, tick]);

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

PropertyViewCount.propTypes = {
  listingKey: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  listedAt: PropTypes.oneOfType([PropTypes.string, PropTypes.number, PropTypes.instanceOf(Date)]),
  property: PropTypes.object,
  className: PropTypes.string,
  size: PropTypes.string,
};

export default PropertyViewCount;
