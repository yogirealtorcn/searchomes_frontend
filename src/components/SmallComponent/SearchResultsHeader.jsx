import { ChartLine } from "lucide-react";
import PropTypes from "prop-types";
import { getFakeSearchVisitorCount } from "../../utils/fakeViewCount";

const SearchResultsHeader = ({
  count,
  location = "",
  className = "",
  listingLabel = "Homes for Sale",
  listingLabelSingular = "Home for Sale",
  loading = false,
  showLabel = false,
  showSearchActivity = false,
}) => {
  const place = String(location || "")
    .replace(/^\/+/, "")
    .replace(/-search-homes$/i, "")
    .trim();
  // Street addresses, postal codes and MLS IDs keep the standard results heading.
  const isArea = showSearchActivity && /^[\p{L}][\p{L}\p{M} .’'()-]{0,79}$/u.test(place);
  const visitors = isArea ? getFakeSearchVisitorCount(place) : null;
  const hasCount = !loading && count != null && Number.isFinite(Number(count));
  const hasVisitors = Number.isSafeInteger(visitors) && visitors > 0;
  if (!hasCount && !place && !loading && !showLabel) return null;

  const heading = (
    <h2
      aria-live="polite"
      aria-busy={loading || undefined}
      className="search-results-heading mb-0 break-words text-[15px] font-semibold leading-5 text-[#142333] [overflow-wrap:anywhere] md:text-lg md:font-bold md:leading-6 md:text-gray-600"
    >
      {loading ? `Loading ${listingLabel.toLowerCase()}` : (
        <>
          {hasCount && `${Number(count).toLocaleString("en-CA")} `}
          {hasCount && Number(count) === 1 ? listingLabelSingular : listingLabel}
        </>
      )}
      {place && (
        <span className="font-medium md:font-bold">
          {" "}in <span className="text-red-600">{place}</span>
          {loading ? "…" : null}
        </span>
      )}
      {loading && !place ? "…" : null}
    </h2>
  );

  if (!isArea) {
    return heading;
  }

  return (
    <>
      {heading}
      {hasVisitors ? (
        <p className={`search-results-visitors flex w-full items-center gap-2 rounded-lg border border-orange-100 bg-orange-50 p-2 text-sm font-medium leading-5 text-gray-700 md:p-3 md:text-base md:leading-6 ${className}`}>
          <ChartLine className="h-4 w-4 shrink-0 text-orange-500" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <strong>{Number(visitors).toLocaleString("en-CA")}+</strong>{" "}
            people are searching properties in <strong>{place}</strong>
          </span>
        </p>
      ) : null}
    </>
  );
};

SearchResultsHeader.propTypes = {
  count: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  location: PropTypes.string,
  className: PropTypes.string,
  listingLabel: PropTypes.string,
  listingLabelSingular: PropTypes.string,
  loading: PropTypes.bool,
  showLabel: PropTypes.bool,
  showSearchActivity: PropTypes.bool,
};

export default SearchResultsHeader;
