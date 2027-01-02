import React, { useState, useCallback, useEffect, useRef } from "react";
import { Search, MapPin, ArrowRight } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../config";
import { authFetch } from "../utils/authFetch";
import { trackSearch } from "../utils/trackEvent";

export const SEARCH_CITIES = [
  "Brampton",
  "Mississauga",
  "Oakville",
  "Milton",
  "Orangeville",
  "Toronto",
  "Kitchener",
  "London",
];

const readableSearchLocation = (search) => {
  const raw = new URLSearchParams(search).get("location") || "";
  if (!raw) return "";
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  if (/edmonton/i.test(decoded)) return "Edmonton";
  return decoded.replace(/^\/+/, "");
};

const HomeSearchBar = ({
  showCityLinks = false,
  syncQuery = false,
  variant = "hero",
  className = "",
}) => {
  const listing = variant === "listing";
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const [searchQuery, setSearchQuery] = useState(() =>
    syncQuery ? readableSearchLocation(routeLocation.search) : ""
  );
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestedResults, setSuggestedResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const abortControllerRef = useRef(null);
  const cacheRef = useRef(new Map());
  const [activeIndex, setActiveIndex] = useState(-1);
  const reducedMotion = useReducedMotion();

  const isCity = (location) =>
    SEARCH_CITIES.some((city) => city.toLowerCase() === String(location).toLowerCase());

  const formatSearchLocation = (location) => {
    if (isPostalCode(location)) {
      return location.toUpperCase().replace(/\s+/g, "");
    }
    if (isListingId(location)) {
      return location.toUpperCase();
    }
    return capitalizeWords(location).split(",").slice(0, 2).join(",").trim();
  };

  const resolveSearchPath = (
    formattedLocation,
    mapView = false,
    result = null,
    forceSearchAll = false
  ) => {
    if (mapView) {
      return `/map?location=${encodeURIComponent(formattedLocation)}`;
    }
    if (forceSearchAll) {
      return `/search/all?location=${encodeURIComponent(formattedLocation)}`;
    }
    if (listing) {
      return `${routeLocation.pathname}?location=${encodeURIComponent(formattedLocation)}`;
    }
    if (result?.type === "city" || isCity(formattedLocation)) {
      if (formattedLocation.toLowerCase() === "edmonton") {
        return "/show/all?location=/Edmonton-search-homes";
      }
      return `/show/all?location=${encodeURIComponent(formattedLocation)}`;
    }
    return `/search/all?location=${encodeURIComponent(formattedLocation)}`;
  };

  const debounce = (func, delay) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();
      timer = setTimeout(() => {
        func.apply(this, [...args, abortControllerRef.current.signal]);
      }, 250);
    };
  };

  const capitalizeWords = (str) => {
    return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };

  const isPostalCode = (str) => {
    return /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(str);
  };

  const isListingId = (str) => {
    return /^[A-Za-z]\d+$/.test(str);
  };

  const handleCityClick = (city) => {
    setSearchQuery(city);
    setShowSuggestions(false);
  };

  const fetchSuggestions = useCallback(
    debounce(async (query, signal) => {
      if (!query || query.length < 2) {
        setSuggestedResults([]);
        return;
      }

      const cacheKey = query.toLowerCase();
      if (cacheRef.current.has(cacheKey)) {
        setSuggestedResults(cacheRef.current.get(cacheKey));
        return;
      }

      setLoading(true);
      try {
        let formattedQuery = query;
        if (!isPostalCode(query) && !isListingId(query)) {
          formattedQuery = capitalizeWords(query);
        }

        const response = await authFetch(
          `${API_BASE_URL}/api/proxy/Property?$top=5&$orderby=ModificationTimestamp desc&$filter=contains(City, '${formattedQuery}')` +
            ` or contains(CityRegion, '${formattedQuery}')` +
            ` or contains(CrossStreet, '${formattedQuery}')` +
            ` or contains(UnparsedAddress, '${formattedQuery}')` +
            ` or contains(PostalCode, '${formattedQuery.replace(
              /\s+/g,
              ""
            )}')` +
            ` or contains(ListingKey, '${formattedQuery}')`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            signal,
          }
        );

        if (!response.ok)
          throw new Error(`HTTP error! Status: ${response.status}`);

        const data = await response.json();
        const uniqueResults = new Map();

        data.value?.slice(0, 5).forEach((item) => {
          const shouldSkip = (value) => {
            if (!value) return true;
            return value.trim() === "#" || value.trim().startsWith("# ");
          };

          if (item.City && !shouldSkip(item.City)) {
            const city = capitalizeWords(item.City);
            if (!uniqueResults.has(`city-${city}`)) {
              uniqueResults.set(`city-${city}`, {
                display: city,
                value: city,
                type: "city",
              });
            }
          }

          if (item.CityRegion && !shouldSkip(item.CityRegion)) {
            const region = capitalizeWords(item.CityRegion);
            if (!uniqueResults.has(`region-${region}`)) {
              uniqueResults.set(`region-${region}`, {
                display: region,
                value: region,
                type: "region",
              });
            }
          }

          if (item.CrossStreet && !shouldSkip(item.CrossStreet)) {
            const street = capitalizeWords(item.CrossStreet);
            if (!uniqueResults.has(`street-${street}`)) {
              uniqueResults.set(`street-${street}`, {
                display: street,
                value: street,
                type: "street",
              });
            }
          }

          if (item.UnparsedAddress && !shouldSkip(item.UnparsedAddress)) {
            let address = item.UnparsedAddress;
            if (address.startsWith("#")) {
              address = address.substring(1).trim();
            }
            address = capitalizeWords(address);
            const formattedAddress = address
              .split(",")
              .slice(0, 2)
              .join(",")
              .trim();
            if (!uniqueResults.has(`address-${formattedAddress}`)) {
              uniqueResults.set(`address-${formattedAddress}`, {
                display: formattedAddress,
                value: formattedAddress,
                type: "address",
              });
            }
          }

          if (item.PostalCode && !shouldSkip(item.PostalCode)) {
            const postalCode = item.PostalCode.toUpperCase().replace(
              /([A-Za-z]\d[A-Za-z]) ?(\d[A-Za-z]\d)/,
              "$1 $2"
            );
            if (!uniqueResults.has(`postal-${postalCode}`)) {
              uniqueResults.set(`postal-${postalCode}`, {
                display: postalCode,
                value: postalCode.replace(/\s+/g, ""),
                type: "postal",
              });
            }
          }

          if (item.ListingKey && !shouldSkip(item.ListingKey)) {
            const listingKey = item.ListingKey.toUpperCase();
            if (!uniqueResults.has(`listing-${listingKey}`)) {
              uniqueResults.set(`listing-${listingKey}`, {
                display: `Listing: ${listingKey}`,
                value: listingKey,
                type: "listing",
              });
            }
          }
        });

        const results = Array.from(uniqueResults.values()).slice(0, 5);
        cacheRef.current.set(cacheKey, results);
        setSuggestedResults(results);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Error fetching property suggestions:", error);
          setSuggestedResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, []),
    []
  );

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    setActiveIndex(-1);
    setShowSuggestions(true);
    fetchSuggestions(query);
  };

  const handleSubmit = (
    location = searchQuery,
    mapView = false,
    result = null,
    forceSearchAll = false,
    fromSearchButton = false
  ) => {
    if (!location.trim()) return;
    setShowSuggestions(false);

    const formattedLocation = formatSearchLocation(location);
    const pendingPath = resolveSearchPath(
      formattedLocation,
      mapView,
      result,
      forceSearchAll
    );

    trackSearch(formattedLocation, {
      searchType: result?.type || "text",
      mapView: Boolean(mapView),
      fromSearchButton: Boolean(fromSearchButton),
      pendingPath,
    });

    if (result) {
      const fetchPropertyDetails = async () => {
        try {
          let filter = "";
          if (result.type === "listing") {
            filter = `ListingKey eq '${result.value}'`;
          } else if (result.type === "postal") {
            filter = `PostalCode eq '${result.value}'`;
          } else if (result.type === "address") {
            filter = `UnparsedAddress eq '${result.value}'`;
          } else if (result.type === "city") {
            filter = `City eq '${result.value}'`;
          } else if (result.type === "region") {
            filter = `CityRegion eq '${result.value}'`;
          } else if (result.type === "street") {
            filter = `CrossStreet eq '${result.value}'`;
          }

          const response = await authFetch(
            `${API_BASE_URL}/api/proxy/Property?$filter=${encodeURIComponent(
              filter
            )}`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
              },
            }
          );

          if (!response.ok)
            throw new Error(`HTTP error! Status: ${response.status}`);

          const data = await response.json();

          if (data.value && data.value.length > 0) {
            localStorage.setItem(
              "propertySearchData",
              JSON.stringify({
                searchQuery: formattedLocation,
                searchType: result.type,
                propertyData: data.value[0],
                timestamp: new Date().toISOString(),
              })
            );
          }

          navigate(pendingPath);
        } catch (error) {
          console.error("Error fetching property details:", error);
          navigate(
            `/search/all?location=${encodeURIComponent(formattedLocation)}`
          );
        }
      };

      fetchPropertyDetails();
    } else {
      navigate(pendingPath);
    }
  };

  useEffect(() => {
    if (!syncQuery) return;
    setSearchQuery(readableSearchLocation(routeLocation.search));
    setShowSuggestions(false);
  }, [syncQuery, routeLocation.search]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".search-container")) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    setActiveIndex(-1);
  }, [suggestedResults]);

  useEffect(() => {
    if (activeIndex < 0) return;
    document.getElementById(`hero-suggestion-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const suggestionsVisible =
    showSuggestions && (loading || suggestedResults.length > 0 || searchQuery.length >= 2);

  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      setShowSuggestions(false);
      return;
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && suggestedResults.length) {
      event.preventDefault();
      setShowSuggestions(true);
      const delta = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((current) => (current + delta + suggestedResults.length) % suggestedResults.length);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const selected = showSuggestions ? suggestedResults[activeIndex] : null;
      if (selected) handleSubmit(selected.value, false, selected, true);
      else handleSubmit(searchQuery, false, null, false, true);
    }
  };

  const bar = (
    <>
      <div className="relative">
        <div className={listing
          ? "flex items-center gap-2 rounded-[10px] border border-[#d7dee6] bg-white p-1 shadow-[0_1px_2px_rgba(20,35,51,0.05)] focus-within:border-[#397dcd] focus-within:shadow-[0_0_0_3px_rgba(135,188,255,0.35)]"
          : "flex items-center gap-1 rounded-2xl border-2 border-[#87BCFF] bg-white p-1.5 shadow-lg focus-within:ring-4 focus-within:ring-blue-100 sm:gap-3 sm:p-2"}
        >
          <div className="relative min-w-0 flex-1">
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={handleSearchKeyDown}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={Boolean(suggestionsVisible)}
              aria-controls="hero-suggestions"
              aria-activedescendant={activeIndex >= 0 ? `hero-suggestion-${activeIndex}` : undefined}
              enterKeyHint="search"
              autoComplete="off"
              aria-label="Search by city, address, postal code or listing ID"
              placeholder="City, address, postal code"
              className={listing
                ? "h-11 w-full rounded-lg border-0 bg-white py-2 pl-10 pr-1 text-sm placeholder:text-sm focus:outline-none focus:ring-0 sm:h-10"
                : "w-full pl-10 pr-1 py-3 text-base rounded-xl border-0 bg-white placeholder:text-sm sm:placeholder:text-base focus:ring-0 focus:outline-none transition-all"}
            />
          </div>
          <button
            type="button"
            onClick={() => handleSubmit(searchQuery, false, null, false, true)}
            className={listing
              ? "inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#87BCFF] px-3 text-sm font-medium text-black transition-colors hover:bg-[#7FB1F0] sm:h-10 sm:px-4"
              : "min-h-11 min-w-11 shrink-0 bg-[#87BCFF] text-black px-3 sm:px-6 py-3 rounded-xl hover:bg-[#7FB1F0] transition-colors flex items-center justify-center gap-2 font-medium shadow-md"}
          >
            <Search className="w-5 h-5" />
            <span className="sr-only sm:not-sr-only">Search</span>
          </button>
        </div>

        <AnimatePresence>
          {suggestionsVisible && (
            <motion.div
              id="hero-suggestions"
              initial={reducedMotion ? false : { opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute left-0 right-0 top-full mt-2 bg-white rounded-xl border border-[#e4e9ef] shadow-lg divide-y divide-gray-100 overflow-hidden z-50"
            >
              <div className="p-2 max-h-[min(20rem,50dvh)] overflow-y-auto overscroll-contain" role="listbox" aria-label="Suggested results">
                {loading ? (
                  <div className="flex justify-center items-center py-4">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                  </div>
                ) : (
                  <>
                    {suggestedResults.length > 0 ? (
                      <>
                        <h3 className="relative z-10 text-left text-xs font-medium text-gray-500 px-3 mb-2 sticky top-0 bg-white py-1">
                          Suggested Results
                        </h3>
                        {suggestedResults.map((result, index) => (
                          <div
                            key={`${result.type}-${result.value}-${index}`}
                            id={`hero-suggestion-${index}`}
                            role="option"
                            aria-selected={index === activeIndex}
                            className={`w-full text-left pl-2 pr-1 py-1 hover:bg-gray-50 rounded-lg flex items-center justify-between gap-1 text-gray-700 transition-colors ${index === activeIndex ? "bg-blue-50" : ""}`}
                          >
                            <button
                              type="button"
                              tabIndex={-1}
                              onClick={() => handleSubmit(result.value, false, result, true)}
                              className="flex min-h-11 min-w-0 flex-1 items-center text-left"
                            >
                              {result.type === "listing" ? (
                                <Search className="w-4 h-4 mr-2 shrink-0 text-gray-400" />
                              ) : (
                                <MapPin className="w-4 h-4 mr-2 shrink-0 text-gray-400" />
                              )}
                              <span className="min-w-0 break-words text-sm sm:text-base">{result.display}</span>
                            </button>
                            <div className="flex shrink-0 items-center">
                              <button
                                type="button"
                                aria-label={`View ${result.display} on map`}
                                onClick={() =>
                                  handleSubmit(result.value, true, result)
                                }
                                className="inline-flex h-11 w-10 items-center justify-center text-xs text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded sm:h-8 sm:w-8"
                                title="View on Map"
                              >
                                <MapPin className="w-4 h-4 sm:w-3 sm:h-3" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Search all for ${result.display}`}
                                onClick={() =>
                                  handleSubmit(
                                    result.value,
                                    false,
                                    result,
                                    true
                                  )
                                }
                                className="inline-flex h-11 w-10 items-center justify-center text-xs text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded sm:h-8 sm:w-8"
                                title="Search All"
                              >
                                <ArrowRight className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </>
                    ) : searchQuery.length >= 2 ? (
                      <p className="text-gray-500 text-sm text-center py-4">
                        No results found for "{searchQuery}"
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {showCityLinks ? (
        <div className="grid grid-cols-2 min-[375px]:grid-cols-3 sm:grid-cols-4 sm:max-w-md mx-auto mt-3 gap-1 text-gray-800 sm:mt-4 sm:gap-x-0 sm:gap-y-1">
          {SEARCH_CITIES.map((city, index) => (
            <button
              key={index}
              type="button"
              aria-pressed={searchQuery === city}
              className="min-h-11 min-w-0 text-sm rounded-full bg-gray-50 px-1 py-2 hover:bg-blue-50 hover:text-blue-700 aria-pressed:bg-blue-50 aria-pressed:text-[#24558F] transition-colors sm:bg-transparent"
              onClick={() => handleCityClick(city)}
            >
              {city}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );

  return (
    <div className={`relative z-20 mx-auto search-container ${className}`}>
      {bar}
    </div>
  );
};

export default HomeSearchBar;
