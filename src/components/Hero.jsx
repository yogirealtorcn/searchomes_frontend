import React, { useState, useCallback, useEffect, useRef } from "react";
import { Search, MapPin, ArrowRight, Sparkles, Layers } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import logo from "../assets/canadian-flag.svg";

const cities = [
  "Brampton",
  "Mississauga",
  "Oakville",
  "Milton",
  "Orangeville",
  "Toronto",
  "Kitchener",
  "London",
];

const Hero = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestedResults, setSuggestedResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const abortControllerRef = useRef(null);
  const cacheRef = useRef(new Map());

  const token = "YOUR_AUTH_TOKEN";

  // Optimized debounce function with request cancellation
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
      }, 250); // Reduced from 300ms to 250ms for faster response
    };
  };

  // Capitalize first letter of each word
  const capitalizeWords = (str) => {
    return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
  };

  // Check if input is a Canadian postal code
  const isPostalCode = (str) => {
    return /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(str);
  };

  // Check if input is a listing ID or key
  const isListingId = (str) => {
    return /^[A-Za-z]\d+$/.test(str);
  };

  // Handle city click from quick links
  const handleCityClick = (city) => {
    setSearchQuery(city);
    navigate(`/show/all?location=${encodeURIComponent(city)}`);
  };

  // Fetch suggestions with debouncing and caching
  const fetchSuggestions = useCallback(
    debounce(async (query, signal) => {
      if (!query || query.length < 2) {
        setSuggestedResults([]);
        return;
      }

      // Check cache first
      const cacheKey = query.toLowerCase();
      if (cacheRef.current.has(cacheKey)) {
        setSuggestedResults(cacheRef.current.get(cacheKey));
        return;
      }

      setLoading(true);
      try {
        // Format query based on input type
        let formattedQuery = query;
        if (!isPostalCode(query) && !isListingId(query)) {
          formattedQuery = capitalizeWords(query);
        }

        const response = await fetch(
          `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$top=5&$filter=contains(City, '${formattedQuery}')` +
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
              Authorization: `Bearer ${token}`,
            },
            signal,
          }
        );

        if (!response.ok)
          throw new Error(`HTTP error! Status: ${response.status}`);

        const data = await response.json();
        const uniqueResults = new Map();

        // Process only the first 5 items for faster rendering
        data.value?.slice(0, 5).forEach((item) => {
          // Helper function to check if a value should be skipped
          const shouldSkip = (value) => {
            if (!value) return true;
            return value.trim() === "#" || value.trim().startsWith("# ");
          };

          // Process City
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

          // Process CityRegion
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

          // Process CrossStreet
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

          // Process UnparsedAddress - remove the leading # if present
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

          // Process PostalCode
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

          // Process ListingKey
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

        const results = Array.from(uniqueResults.values()).slice(0, 5); // Limit to 5 suggestions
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

  // Handle search input changes
  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    setShowSuggestions(true);
    fetchSuggestions(query);
  };

  // Handle form submission (unchanged)
  const handleSubmit = (
    location = searchQuery,
    mapView = false,
    result = null,
    forceSearchAll = false // New parameter to force /search/all navigation
  ) => {
    if (!location.trim()) return;
    setShowSuggestions(false);

    let formattedLocation;

    if (isPostalCode(location)) {
      formattedLocation = location.toUpperCase().replace(/\s+/g, "");
    } else if (isListingId(location)) {
      formattedLocation = location.toUpperCase();
    } else {
      formattedLocation = capitalizeWords(location)
        .split(",")
        .slice(0, 2)
        .join(",")
        .trim();
    }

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

          const response = await fetch(
            `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$filter=${encodeURIComponent(
              filter
            )}`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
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

          // Updated navigation logic
          if (mapView) {
            navigate(`/map?location=${encodeURIComponent(formattedLocation)}`);
          } else if (forceSearchAll) {
            // Always go to /search/all when forceSearchAll is true (ArrowRight click)
            navigate(
              `/search/all?location=${encodeURIComponent(formattedLocation)}`
            );
          } else if (result.type === "city") {
            navigate(
              `/show/all?location=${encodeURIComponent(formattedLocation)}`
            );
          } else {
            navigate(
              `/search/all?location=${encodeURIComponent(formattedLocation)}`
            );
          }
        } catch (error) {
          console.error("Error fetching property details:", error);
          navigate(
            `/search/all?location=${encodeURIComponent(formattedLocation)}`
          );
        }
      };

      fetchPropertyDetails();
    } else {
      if (formattedLocation.toLowerCase() === "edmonton") {
        navigate("/show/all?location=/Edmonton-search-homes");
      } else if (isCity(formattedLocation)) {
        navigate(`/show/all?location=${encodeURIComponent(formattedLocation)}`);
      } else {
        navigate(
          `/search/all?location=${encodeURIComponent(formattedLocation)}`
        );
      }
    }
  };
  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".search-container")) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Clean up abort controller
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 my-3 bg-gradient-to-t">
      <div className="relative z-10 max-w-7xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="relative max-w-md mx-auto search-container md:mt-8 -mt-20"
        >
          <div className="flex flex-col mt-6 rounded-xl md:flex-row gap-4 p-2 bg-white/80 backdrop-blur-md shadow-lg md:border-2 md:rounded-lg md:outline-none md:border-[#FFBB9B]">
            <div className="relative flex-1 md:border-0 border-2 rounded-lg outline-none border-[#FFBB9B]">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={() => setShowSuggestions(true)}
                placeholder="Enter city, address, postal code, or listing ID..."
                className="w-full pl-10 pr-4 py-3 rounded-xl border-0 bg-white/90 shadow-sm focus:ring-0 focus:outline-none transition-all"
              />
            </div>
            <button
              onClick={() => handleSubmit()}
              className="w-auto bg-[#FFBB9B] text-white px-6 py-3 rounded-xl hover:bg-orange-300 transition-colors flex items-center justify-center gap-2 font-medium shadow-md"
            >
              <Search className="w-5 h-5" />
              <span>Search</span>
            </button>
          </div>

          {/* Quick city links */}
          <div className="flex flex-wrap justify-center mt-4 gap-2 text-gray-800 text-sm">
            {cities.map((city, index) => (
              <button
                key={index}
                className="text-xs px-3 py-1 bg-white/50 rounded-full cursor-pointer hover:bg-white hover:text-blue-500 transition-colors"
                onClick={() => handleCityClick(city)}
              >
                {city}
              </button>
            ))}
          </div>

          {/* Suggestions dropdown */}
          <AnimatePresence>
            {showSuggestions && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute left-0 right-0 mt-2 bg-white rounded-xl shadow-lg divide-y divide-gray-100 overflow-hidden z-50"
              >
                <div className="p-2 max-h-80 overflow-y-auto">
                  {loading ? (
                    <div className="flex justify-center items-center py-4">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                    </div>
                  ) : (
                    <>
                      {suggestedResults.length > 0 ? (
                        <>
                          <h3 className="text-xs font-medium text-gray-500 px-3 mb-2 sticky top-0 bg-white py-1">
                            Suggested Results
                          </h3>
                          {suggestedResults.map((result, index) => (
                            <div
                              key={`${result.type}-${result.value}-${index}`}
                              className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-lg flex items-center justify-between text-gray-700 transition-colors"
                            >
                              <div className="flex items-center">
                                {result.type === "listing" ? (
                                  <Search className="w-4 h-4 mr-2 text-gray-400" />
                                ) : (
                                  <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                                )}
                                <span>{result.display}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() =>
                                    handleSubmit(result.value, true, result)
                                  }
                                  className="p-1 text-xs text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded"
                                  title="View on Map"
                                >
                                  <MapPin className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() =>
                                    handleSubmit(
                                      result.value,
                                      false,
                                      result,
                                      true
                                    )
                                  } // Added forceSearchAll=true
                                  className="p-1 text-xs text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded"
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
        </motion.div>
      </div>
    </div>
  );
};

export default Hero;
