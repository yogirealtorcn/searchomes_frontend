const SearchResultsHeader = ({
  count,
  location = "",
  className = "",
  listingLabel = "Homes for Sale",
  listingLabelSingular = "Home for Sale",
  loading = false,
  showLabel = false,
}) => {
  const place = String(location || "")
    .replace(/^\/+/, "")
    .replace(/-search-homes$/i, "")
    .trim();
  const hasCount = !loading && count != null && Number.isFinite(Number(count));
  if (!hasCount && !place && !loading && !showLabel) return null;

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

export default SearchResultsHeader;
