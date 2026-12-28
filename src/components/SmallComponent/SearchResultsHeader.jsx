import { useEffect, useState } from "react";
import { ChartLine } from "lucide-react";
import PropTypes from "prop-types";
import { API_BASE_URL } from "../../config";

function useSearchVisitors(place) {
  const [activity, setActivity] = useState(null);
  useEffect(() => {
    if (!place) return;
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/api/events/search-activity?location=${encodeURIComponent(place)}`, {
      signal: controller.signal,
    })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!controller.signal.aborted) setActivity({ place, visitors: data?.visitors });
      })
      .catch(() => {
        if (!controller.signal.aborted) setActivity(null);
      });
    return () => controller.abort();
  }, [place]);

  return activity?.place === place ? activity.visitors : null;
}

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
  const visitors = useSearchVisitors(isArea ? place : "");
  const hasCount = !loading && count != null && Number.isFinite(Number(count));
  if (!hasCount && !place && !loading && !showLabel) return null;

  if (isArea) {
    const hasVisitors = Number.isSafeInteger(visitors) && visitors > 0;
    if (!hasVisitors && !hasCount && !loading) return null;

    return (
      <h2
        aria-live="polite"
        aria-busy={loading && !hasVisitors}
        className={`flex items-center gap-2 rounded-lg border border-orange-100 bg-orange-50 p-2 text-sm font-medium leading-5 text-gray-700 md:p-3 md:text-base md:leading-6 ${className}`}
      >
        <ChartLine className="h-4 w-4 shrink-0 text-orange-500" aria-hidden="true" />
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          {hasVisitors ? (
            <>
              <strong>{visitors.toLocaleString("en-CA")}</strong>{" "}
              <span className="max-md:sr-only">{visitors === 1 ? "visitor" : "visitors"} </span>
              searched <span className="max-md:sr-only">for properties </span>in{" "}
              <strong>{place}</strong>{" "}
              <span className="block text-xs text-gray-600 first-letter:uppercase md:inline md:text-inherit">
                <span className="max-md:sr-only">in the </span>last 30 days
              </span>
            </>
          ) : loading ? (
            <span aria-hidden="true" className="block h-4 w-3/4 max-w-md rounded bg-orange-100 motion-safe:animate-pulse md:my-1" />
          ) : (
            <>
              <strong>{Number(count).toLocaleString("en-CA")}</strong>{" "}
              {Number(count) === 1 ? listingLabelSingular : listingLabel} in <strong>{place}</strong>
            </>
          )}
        </span>
      </h2>
    );
  }

  return (
    <h2
      aria-live="polite"
      aria-busy={loading || undefined}
      className={`mb-3 mt-4 break-words text-[15px] font-semibold leading-5 text-[#142333] [overflow-wrap:anywhere] md:text-lg md:font-bold md:leading-6 md:text-gray-600 ${className}`}
    >
      {loading ? `Loading ${listingLabel.toLowerCase()}` : (
        <>
          {hasCount && `${Number(count).toLocaleString("en-CA")} `}
          {hasCount && Number(count) === 1 ? listingLabelSingular : listingLabel}
        </>
      )}
      {place && (
        <span className="block font-medium text-[#697586] md:inline md:font-bold md:text-inherit">
          {" "}in <span className="text-[#2864a5] md:text-red-600">{place}</span>
          {loading ? "…" : null}
        </span>
      )}
      {loading && !place ? "…" : null}
    </h2>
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
