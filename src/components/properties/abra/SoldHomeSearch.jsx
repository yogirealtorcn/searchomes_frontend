import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  FaBed,
  FaBuilding,
  FaMapMarkerAlt,
  FaGlobe,
  FaMapSigns,
  FaBriefcase,
  FaRulerCombined,
  FaRulerVertical,
  FaClipboardList,
  FaMapPin,
  FaTag,
  FaMoneyBillWave,
  FaChevronLeft,
  FaChevronRight,
  FaTimes,
  FaHome,
} from "react-icons/fa";
import { debounce } from "lodash";
import MortgageCalculator from "./MortgageCalculator";
import ContactForm from "../../contact/contactForm";
import { BathIcon } from "lucide-react";
import TimeDisplay from "../../SmallComponent/TimeDisplay";

const SoldHomeSearch = () => {
  const [properties, setProperties] = useState([]);
  const [mediaData, setMediaData] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [propertyTypeFilter, setPropertyTypeFilter] = useState(
    "Residential Freehold"
  );

  const [statusFilter, setStatusFilter] = useState("Sold");
  const [transactionTypeFilter, setTransactionTypeFilter] =
    useState("For Sale");
  // const [priceRange, setPriceRange] = useState({ min: "", max: "" });
  const [allPropertyImages, setAllPropertyImages] = useState([]);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [currentFullScreenIndex, setCurrentFullScreenIndex] = useState(0);
  const [activeTab, setActiveTab] = useState("Key Facts");
  const itemsPerPage = 10;
  const [activeTabListingHistory, setActiveTabListingHistory] =
    useState("listing");
  const [propertyRooms, setPropertyRooms] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [imageLoadingStates, setImageLoadingStates] = useState({});
  const [prefetchedPage, setPrefetchedPage] = useState(null);
  const [listingHistory, setListingHistory] = useState([]);
  const mediaDataCache = useRef({});

  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const searchLocation = queryParams.get("location");
  const searchLocationCity = queryParams.get("city");
  const [totalHomesForSale, setTotalHomesForSale] = useState(0);
  const [bedFilter, setBedFilter] = useState("");
  const [ageFilter, setAgeFilter] = useState("new");

  const [priceRange, setPriceRange] = useState({
    min: searchLocation?.toLowerCase().includes("toronto") ? 350000 : 500000,
    max: "",
  });

  const token =
    "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ2ZW5kb3IvdHJyZWIvODE0OSIsImF1ZCI6IkFtcFVzZXJzUHJkIiwicm9sZXMiOlsiQW1wVmVuZG9yIl0sImlzcyI6InByb2QuYW1wcmUuY2EiLCJleHAiOjI1MzQwMjMwMDc5OSwiaWF0IjoxNzQyNDg3MjI0LCJzdWJqZWN0VHlwZSI6InZlbmRvciIsInN1YmplY3RLZXkiOiI4MTQ5IiwianRpIjoiN2JmNTIzYzY5ZmEzYjliZiIsImN1c3RvbWVyTmFtZSI6InRycmViIn0.pdTKWIHU6PtOu6Qq1NHKJvgSU-yUEVrbqXSNmFG68RE";

  useEffect(() => {
    setPriceRange((prev) => ({
      ...prev,
      min: searchLocation?.toLowerCase().includes("toronto") ? 350000 : 500000,
    }));
  }, [searchLocation]);

  // Initialize image loading states when properties are fetched
  useEffect(() => {
    if (properties.length > 0) {
      const initialLoadingStates = {};
      properties.forEach((property) => {
        initialLoadingStates[property.ListingKey] = true;
      });
      setImageLoadingStates(initialLoadingStates);

      // Prefetch media for all properties on the current page
      properties.forEach((property) => {
        if (!mediaDataCache.current[property.ListingKey]) {
          fetchMediaForProperty(property.ListingKey);
        }
      });
    }
  }, [properties]);

  useEffect(() => {
    if (hasMore && !loading && page > 1) {
      const nextPage = page + 1;
      if (prefetchedPage !== nextPage) {
        setPrefetchedPage(nextPage);
        fetchProperties(nextPage, true); // isPrefetch = true
      }
    }
  }, [page, hasMore, loading]);

  // Update the useEffect that handles property fetching
  useEffect(() => {
    const fetchInitialData = async () => {
      await fetchProperties(1);
      // After properties are loaded, fetch media for all properties on the page
      if (properties.length > 0) {
        properties.forEach((property) => {
          if (!mediaData[property.ListingKey]) {
            fetchMediaForProperty(property.ListingKey);
          }
        });
      }
    };
    fetchInitialData();
  }, [
    searchLocation,
    propertyTypeFilter,
    statusFilter,
    transactionTypeFilter,
    priceRange,
    bedFilter,
  ]);

  useEffect(() => {
    // Clean up duplicates when filters change
    setProperties((prev) => {
      const uniqueProperties = [];
      const seenKeys = new Set();

      prev.forEach((property) => {
        if (!seenKeys.has(property.ListingKey)) {
          seenKeys.add(property.ListingKey);
          uniqueProperties.push(property);
        }
      });

      return uniqueProperties;
    });
  }, [
    searchLocation,
    propertyTypeFilter,
    statusFilter,
    transactionTypeFilter,
    priceRange,
    bedFilter,
  ]);

  // Prefetch next page when current page is loaded
  useEffect(() => {
    let isFetching = false;

    const handleScroll = () => {
      const scrollPosition =
        window.innerHeight + document.documentElement.scrollTop;
      const offset = document.documentElement.offsetHeight - 300; // Reduced threshold

      if (scrollPosition >= offset && !loading && hasMore && !isFetching) {
        isFetching = true;
        setPage((prevPage) => prevPage + 1);

        // Reset after a short delay to prevent multiple triggers
        setTimeout(() => {
          isFetching = false;
        }, 500);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [loading, hasMore]);

  const fetchProperties = async (pageNum, isPrefetch = false) => {
    if (!isPrefetch) setLoading(true);
  
    try {
      // Fetch saved addresses from localStorage
      const savedAddresses = JSON.parse(localStorage.getItem("savedAddresses") || "[]") || [];
      const currentSearch = searchLocation?.toLowerCase().trim();
      let filterParts = [];
  
      // Get cities for the region if searchLocation is a region
      const regionCities = getRegionCities(searchLocation);
  
      // Check for saved address match
      if (currentSearch && !regionCities) {
        const matchingAddress = savedAddresses.find(
          (addr) => addr.value.toLowerCase().trim() === currentSearch
        );
  
        if (matchingAddress) {
          // Fetch using stored address first
          const addressUrl = `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$filter=contains(UnparsedAddress, '${matchingAddress.value}') or contains(PostalCode, '${matchingAddress.value}') or contains(ListingKey, '${matchingAddress.value}')`;
  
          const apiResponse = await fetch(addressUrl, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          });
  
          if (!apiResponse.ok) throw new Error(`HTTP error! Status: ${apiResponse.status}`);
  
          const apiData = await apiResponse.json();
  
          if (!isPrefetch) {
            setProperties(apiData.value || []);
            setHasMore(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
          return;
        }
      }
  
      // If searchLocation is a region, build filter for its cities
      if (regionCities) {
        const cityFilters = regionCities.map(city => `contains(City, '${city}')`).join(" or ");
        filterParts.push(`(${cityFilters})`);
      } 
      // Otherwise, proceed with normal location filtering
      else if (searchLocation) {
        const sanitizedLocation = searchLocation.replace(/'/g, "");
        filterParts.push(
          `(${[
        
            `contains(City, '${sanitizedLocation}')`,
    
          ].join(" or ")})`
        );
      }
  
      // Rest of your filter conditions (bedrooms, status, price range etc.)
      if (bedFilter) {
        filterParts.push(`BedroomsTotal ge ${bedFilter}`);
      }
  
      // Apply status filter
      if (statusFilter !== "All") {
        const statusMap = {
          Active: "Sold",
          Pending: "Pending",
          Sold: "Sold",
          Terminated: "Terminated",
          Suspend: "Suspend",
        };
        if (statusFilter in statusMap) {
          filterParts.push(`MlsStatus eq '${statusMap[statusFilter]}'`);
        }
      }
  
      // Apply transaction type filter
      if (transactionTypeFilter !== "All") {
        if (
          transactionTypeFilter === "For Sale" ||
          transactionTypeFilter === "For Lease"
        ) {
          filterParts.push(`TransactionType eq '${transactionTypeFilter}'`);
        }
      }
  
      // Apply price range filter
      if (priceRange.min !== "" || priceRange.max !== "") {
        let minPrice =
          priceRange.min !== ""
            ? parseInt(priceRange.min)
            : searchLocation?.toLowerCase().includes("toronto")
            ? 350000
            : 500000;
        let maxPrice =
          priceRange.max !== ""
            ? parseInt(priceRange.max)
            : Number.MAX_SAFE_INTEGER;
  
        minPrice = Math.max(minPrice, 0);
  
        if (minPrice > 0 || maxPrice < Number.MAX_SAFE_INTEGER) {
          filterParts.push(
            `ListPrice ge ${minPrice}${
              maxPrice < Number.MAX_SAFE_INTEGER
                ? ` and ListPrice le ${maxPrice}`
                : ""
            }`
          );
        }
      }
  
      // Construct API request
      const filterQuery =
        filterParts.length > 0 ? `&$filter=${filterParts.join(" and ")}` : "";
      const orderBy = "&$orderby=ModificationTimestamp desc";
      const requestUrl = `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$top=${itemsPerPage}&$skip=${
        (pageNum - 1) * itemsPerPage
      }${filterQuery}${orderBy}`;
  
      const response = await fetch(requestUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
  
      if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
  
      const data = await response.json();
  
      if (!isPrefetch) {
        if (pageNum === 1) {
          setProperties(data.value || []);
        } else {
          setProperties((prev) => {
            const existingKeys = new Set(prev.map((p) => p.ListingKey));
            const newProperties = (data.value || []).filter(
              (property) => !existingKeys.has(property.ListingKey)
            );
            return [...prev, ...newProperties];
          });
        }
        setHasMore(data.value.length === itemsPerPage);
      }
    } catch (error) {
      console.error("Error fetching properties:", error);
    } finally {
      if (!isPrefetch) setLoading(false);
    }
  };

  const debouncedFetchProperties = useCallback(
    debounce((pageNum) => fetchProperties(pageNum), 300),
    [
      token,
      searchLocation,
      propertyTypeFilter,
      statusFilter,
      transactionTypeFilter,
      priceRange,
      ageFilter,
    ]
  );

  const fetchMediaForProperty = async (listingKey) => {
    // Check cache first
    if (mediaDataCache.current[listingKey]) {
      setMediaData((prev) => ({
        ...prev,
        [listingKey]: mediaDataCache.current[listingKey],
      }));
      setImageLoadingStates((prev) => ({
        ...prev,
        [listingKey]: false,
      }));
      return;
    }

    // Start loading (but don't clear existing image)
    setImageLoadingStates((prev) => ({
      ...prev,
      [listingKey]: true,
    }));

    try {
      const response = await fetch(
        `https://backend-theta-rust-73.vercel.app/api/proxy/Media?$filter=ResourceRecordKey eq '${listingKey}'`,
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

      const mediaData = await response.json();

      // Update cache
      mediaDataCache.current[listingKey] = mediaData.value;

      setMediaData((prev) => ({
        ...prev,
        [listingKey]: mediaData.value,
      }));
    } catch (error) {
      console.error("Error fetching media:", error);
    } finally {
      setImageLoadingStates((prev) => ({
        ...prev,
        [listingKey]: false,
      }));
    }
  };

  const fetchAllImagesForProperty = async (listingKey) => {
    try {
      if (mediaDataCache.current[listingKey]) {
        return processMediaData(mediaDataCache.current[listingKey]);
      }

      const response = await fetch(
        `https://backend-theta-rust-73.vercel.app/api/proxy/Media?$filter=ResourceRecordKey eq '${listingKey}'`,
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
      mediaDataCache.current[listingKey] = data.value;

      return processMediaData(data.value);
    } catch (error) {
      console.error("Error fetching property images:", error);
      return [];
    }
  };

  const processMediaData = (mediaItems) => {
    return mediaItems.reduce((acc, current) => {
      const baseKey = current.MediaKey.split("-")[0];
      const exists = acc.some(
        (item) => item.MediaKey.split("-")[0] === baseKey
      );
      if (!exists) {
        const allVersions = mediaItems.filter((item) =>
          item.MediaKey.startsWith(baseKey)
        );
        const original =
          allVersions.find(
            (item) =>
              !item.MediaKey.includes("-t") &&
              !item.MediaKey.includes("-m") &&
              !item.MediaKey.includes("-l")
          ) || allVersions[0];
        acc.push(original);
      }
      return acc;
    }, []);
  };

  const fetchPropertyRooms = async (listingKey) => {
    try {
      const response = await fetch(
        `https://backend-theta-rust-73.vercel.app/api/proxy/PropertyRooms?$filter=ListingKey eq '${listingKey}'`,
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
      setPropertyRooms(data.value || []);
    } catch (error) {
      console.error("Error fetching property rooms:", error);
      setPropertyRooms([]);
    }
  };

  const handlePropertyClick = async (property) => {
    setSelectedProperty(property);
    const images = await fetchAllImagesForProperty(property.ListingKey);
    setAllPropertyImages(images);
    setCurrentFullScreenIndex(0);
    await fetchPropertyRooms(property.ListingKey);
    await fetchListingHistoryByAddress(property.UnparsedAddress);
    await fetchHomesForSaleCount(property.UnparsedAddress);
  };

  const handleImageError = (listingKey) => {
    setImageLoadingStates((prev) => ({
      ...prev,
      [listingKey]: false,
    }));
    // Optionally set a placeholder image in mediaData
  };

  useEffect(() => {
    setPage(1);
    fetchProperties(1); // Call directly without debounce
  }, [
    searchLocation,
    propertyTypeFilter,
    statusFilter,
    transactionTypeFilter,
    priceRange,
    bedFilter,
  ]);

  useEffect(() => {
    debouncedFetchProperties(page);
  }, [page, debouncedFetchProperties]);

  const getRegionCities = (location) => {
    if (!location) return null;
    
    const lowerLocation = location.toLowerCase();

    if (lowerLocation.includes("peel")) {
      return ["Mississauga", "Brampton", "Caledon"];
    } else if (lowerLocation.includes("york")) {
      return [
        "Vaughan", 
        "Markham", 
        "Richmond Hill", 
        "Aurora", 
        "Newmarket",
        "Whitchurch-Stouffville",
        "King City",
        "East Gwillimbury",
        "Georgina"
      ];
    } else if (lowerLocation.includes("durham")) {
      return [
        "Pickering",
        "Oshawa",
        "Ajax",
        "Whitby",
        "Clarington",
        "Uxbridge",
        "Brock",
        "Scugog"
      ];
    } else if (lowerLocation.includes("halton")) {
      return ["Burlington", "Oakville", "Milton", "Halton Hills"];
    }
    return null;
  };


  const fetchListingHistoryByAddress = async (address) => {
    try {
      if (!address) {
        setListingHistory([]);
        return;
      }

      // Clean and encode the address
      const cleanedAddress = address
        .replace(/'/g, "''") // Escape single quotes for OData
        .replace(/[#]/g, ""); // Remove special characters that might cause issues

      const response = await fetch(
        `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$filter=contains(UnparsedAddress,'${encodeURIComponent(
          cleanedAddress
        )}')&$orderby=ModificationTimestamp desc`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data = await response.json();
      setListingHistory(data.value || []);
    } catch (error) {
      console.error("Error fetching listing history:", error);
      setListingHistory([]);
    }
  };

  const fetchTotalHomesForSale = async () => {
    try {
      const sanitizedLocation = searchLocation?.replace(/'/g, "");
      const regionCities = searchLocation
        ? getRegionCities(searchLocation)
        : null;

      let filterParts = [];

      // If we have region cities, build a filter for them
      if (regionCities) {
        const cityFilters = regionCities
          .map((city) => `contains(City, '${city}')`)
          .join(" or ");
        filterParts.push(`(${cityFilters})`);
      } else if (searchLocation) {
        // Original location filtering if not a region
        const sanitizedLocation = searchLocation.replace(/'/g, "");
        filterParts.push(
          `(${[
            `contains(City, '${sanitizedLocation}')`,
            `contains(CityRegion, '${sanitizedLocation}')`,
            `contains(CrossStreet, '${sanitizedLocation}')`,
            `contains(UnparsedAddress, '${sanitizedLocation}')`,
            `contains(PostalCode, '${sanitizedLocation}')`,
          ].join(" or ")})`
        );
      }
      // Add filters for active listings for sale
      filterParts.push(`MlsStatus eq 'Sold'`);
      filterParts.push(`TransactionType eq 'For Sale'`);

      const filterQuery =
        filterParts.length > 0 ? `&$filter=${filterParts.join(" and ")}` : "";
      const countUrl = `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$count=true${filterQuery}`;

      const response = await fetch(countUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok)
        throw new Error(`HTTP error! Status: ${response.status}`);

      const data = await response.json();
      setTotalHomesForSale(data["@odata.count"] || 0);
    } catch (error) {
      console.error("Error fetching total homes count:", error);
      setTotalHomesForSale(0);
    }
  };

  // Call this function in useEffect when searchLocation changes
  useEffect(() => {
    if (searchLocation) {
      fetchTotalHomesForSale();
    }
  }, [searchLocation]);

  const PropertyCardSkeleton = () => (
    <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200 animate-pulse">
      <div className="w-full h-40 sm:h-48 md:h-52 bg-gray-300"></div>
      <div className="p-4 space-y-3">
        <div className="h-4 bg-gray-300 rounded w-1/4"></div>
        <div className="h-6 bg-gray-300 rounded w-3/4"></div>
        <div className="h-4 bg-gray-300 rounded w-2/3"></div>
        <div className="h-4 bg-gray-300 rounded w-1/2"></div>
      </div>
    </div>
  );

  return (
    <div className="p-6">
      <div
        className={`fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300 ${
          showFilters ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      ></div>

      {loading && properties.length === 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6 mt-10 sm:mt-0">
          {[...Array(10)].map((_, i) => (
            <PropertyCardSkeleton key={i} />
          ))}
        </div>
      )}

      {properties.length === 0 && !loading && (
        <p className="text-center text-gray-500">
          No properties found matching your search.
        </p>
      )}

      {/* {totalHomesForSale > 0 && (
        <p className="text-lg font-bold text-gray-600 sm:mb-2 mb-4 sm:mt-0 mt-0">
          {totalHomesForSale.toLocaleString()}{" "}
          {totalHomesForSale === 1 ? "Home" : "Homes"} for Sales in
          <span className="text-red-600"> {searchLocation}</span>
          {searchLocationCity ? ` in ${searchLocationCity}` : ""}
        </p>
      )} */}

      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-2 mt-0 sm:mt-0">
        {properties.map((property) => (
          <div
            key={property.ListingKey}
            className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden cursor-pointer border border-gray-200"
            onClick={() => handlePropertyClick(property)}
          >
            {/* Property Image */}
            <div className="w-full h-44 sm:h-52 md:h-56 relative">
              {imageLoadingStates[property.ListingKey] && (
                <div className="absolute inset-0 bg-gray-200 animate-pulse"></div>
              )}

              {mediaData[property.ListingKey]?.[0]?.MediaURL ? (
                <img
                  src={mediaData[property.ListingKey][0].MediaURL}
                  alt="Property"
                  className={`w-full h-full object-cover transition-opacity duration-300 ${
                    imageLoadingStates[property.ListingKey]
                      ? "opacity-90"
                      : "opacity-100"
                  }`}
                  loading="lazy"
                  onLoad={() => handleImageLoad(property.ListingKey)}
                  onError={() => handleImageError(property.ListingKey)}
                />
              ) : (
                <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400 text-xs sm:text-sm">
                  {imageLoadingStates[property.ListingKey]
                    ? "Loading..."
                    : "No Image Available"}
                </div>
              )}

              {/* Timestamp and Property Type */}
              <div className="absolute bottom-2 left-2 flex items-center gap-2">
                <span className="bg-gray-900 text-nowrap text-white text-[7px] px-2 py-0.5 rounded-full font-medium">
                  {/* {property.PropertyType?.startsWith("Residential")
                    ? "For Sale"
                    : property.PropertyType || "N/A"} */}

                  {property.PropertySubType || "N/A"}
                </span>
                <TimeDisplay timestamp={property.ModificationTimestamp} />
              </div>
            </div>

            {/* Property Details */}
            <div className="p-3 sm:p-4 space-y-2">
              <h3 className="text-lg sm:text-xl font-semibold text-black">
                {property.ListPrice
                  ? `$${property.ListPrice.toLocaleString()}`
                  : "Price on Request"}
              </h3>

              <p className="text-xs sm:text-sm text-gray-700">
                {property.BedroomsTotal || 1} Bed &bull;{" "}
                {property.BathroomsTotalInteger || 1} Bath &bull;{" "}
                {/* {property.LivingArea
                  ? `${property.LivingArea} Sqft.`
                  : "Size N/A"} */}
              </p>

              <p className="text-xs sm:text-sm text-gray-500">
                {property.UnparsedAddress}
              </p>
            </div>
          </div>
        ))}
      </div>
      {loading && properties.length > 0 && (
        <div className="flex justify-center my-8">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-500"></div>
        </div>
      )}

      {/* Property Details Modal */}
      {selectedProperty && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-[9999] mt-0">
          <div className="bg-white p-8 rounded-lg shadow-2xl w-11/12 md:w-2/3 lg:w-1/2 max-h-[90vh] overflow-y-auto relative">
            <button
              className="absolute top-4 right-4 bg-red-600 text-white px-4 py-2 rounded-full text-lg"
              onClick={() => setSelectedProperty(null)}
            >
              <FaTimes />
            </button>

            {/* Property Image */}
            <div className="py-2">
              {allPropertyImages.length > 0 && (
                <div
                  className="cursor-pointer"
                  onClick={() => setShowAllPhotos(true)}
                >
                  <img
                    src={allPropertyImages[0].MediaURL}
                    alt="Property"
                    className="w-full h-60 object-cover rounded-md"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src =
                        "https://via.placeholder.com/600x400?text=Image+Not+Available";
                    }}
                  />
                </div>
              )}
            </div>

            {/* Image Preview Section */}
            <div className="mb-4">
              {allPropertyImages.length > 0 && (
                <div className="flex space-x-2 overflow-x-auto pb-2">
                  {allPropertyImages.slice(0, 5).map((image, index) => (
                    <div
                      key={index}
                      className="flex-shrink-0 cursor-pointer"
                      onClick={() => {
                        setCurrentFullScreenIndex(index);
                        setShowAllPhotos(true);
                      }}
                    >
                      <img
                        src={image.MediaURL}
                        alt={image.ShortDescription || "Property"}
                        className="h-24 object-cover rounded"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src =
                            "https://via.placeholder.com/150?text=Image+Not+Available";
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-semibold">Photos</h3>
                {allPropertyImages.length > 0 && (
                  <button
                    className="text-orange-500 font-medium"
                    onClick={() => setShowAllPhotos(true)}
                  >
                    {allPropertyImages.length > 1
                      ? `See all ${allPropertyImages.length} photos`
                      : "View full photo"}
                  </button>
                )}
              </div>
            </div>

            {/* Main Property Details */}
            <div className="w-full max-w-4xl mx-auto bg-white shadow-lg rounded-xl p-6">
              {/* Price & Location */}
              <h2 className="text-2xl font-bold my-4 text-gray-900">
                {selectedProperty.ListPrice
                  ? `$${selectedProperty.ListPrice.toLocaleString()}`
                  : "Price on Request"}
              </h2>
              <p className="text-sm sm:text-base md:text-lg text-gray-800 font-semibold flex items-center gap-1 sm:gap-2">
                <FaMapMarkerAlt className="text-red-500" />
                {selectedProperty.UnparsedAddress}
              </p>

              {/* Property Details Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 gap-3 text-gray-700 text-xs sm:text-sm md:text-base lg:text-lg mt-6">
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaBed /> {selectedProperty.BedroomsTotal || 1} Bed
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <BathIcon /> {selectedProperty.BathroomsTotalInteger || 1}{" "}
                  Bath
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaBuilding /> {selectedProperty.BoardPropertyType || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaMapMarkerAlt /> {selectedProperty.CityRegion || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaGlobe /> {selectedProperty.Country || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaMapSigns /> {selectedProperty.CrossStreet || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaBriefcase /> {selectedProperty.ListOfficeName || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaRulerCombined /> {selectedProperty.LotDepth || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaRulerVertical /> {selectedProperty.LotWidth || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaClipboardList /> {selectedProperty.PropertyType || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaMapPin /> {selectedProperty.City || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaTag /> {selectedProperty.MlsStatus || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaMoneyBillWave />{" "}
                  {selectedProperty.TaxAnnualAmount || "N/A"}
                </p>
                <p className="flex items-center gap-1 sm:gap-2">
                  <FaHome />{" "}
                  {selectedProperty?.LivingAreaRange
                    ? `${selectedProperty.LivingAreaRange} sqft`
                    : "N/A"}
                </p>
              </div>
            </div>

            {/* Listing History */}
            <div className="w-full max-w-4xl mx-auto bg-white shadow-lg rounded-xl p-6">
              {/* Tabs */}
              <div className="flex justify-between border-b">
                <button
                  className={`flex-1 py-3 text-sm sm:text-base transition-all duration-200 ${
                    activeTabListingHistory === "listing"
                      ? "border-b-2 border-red-500 text-red-500 font-semibold"
                      : "text-gray-600 hover:text-red-500"
                  }`}
                  onClick={() => setActiveTabListingHistory("listing")}
                >
                  Listing History
                </button>
                <button
                  className={`flex-1 py-3 text-sm sm:text-base transition-all duration-200 ${
                    activeTabListingHistory === "price"
                      ? "border-b-2 border-red-500 text-red-500 font-semibold"
                      : "text-gray-600 hover:text-red-500"
                  }`}
                  onClick={() => setActiveTabListingHistory("price")}
                >
                  Price Changes
                </button>
              </div>

              {/* Listing History Content */}
              {activeTabListingHistory === "listing" ? (
                <div className="mt-6 space-y-4">
                  {listingHistory.map((property, index) => (
                    <div key={property.ListingKey || index}>
                      {/* Desktop View (Table Layout) */}
                      <div className="hidden sm:block">
                        <table className="min-w-full divide-y divide-gray-200 shadow-md rounded-lg overflow-hidden">
                          <thead className="bg-gray-100 dark:bg-gray-800">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                Listing Key
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                Status
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                Price
                              </th>
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                                Date Listed
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                            <tr className="hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-200">
                                {property.ListingKey}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                {property.MlsStatus}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                {property.ListPrice
                                  ? `$${property.ListPrice.toLocaleString()}`
                                  : "N/A"}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                {property.OriginalEntryTimestamp
                                  ? new Date(
                                      property.OriginalEntryTimestamp
                                    ).toLocaleDateString()
                                  : "N/A"}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile View (Professional UI) */}
                      <div className="sm:hidden border border-gray-200 dark:border-gray-700 rounded-lg shadow-sm bg-white dark:bg-gray-900 p-2.5 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="text-gray-500 dark:text-gray-400 text-xs font-medium">
                            Listing Key
                          </div>
                          <div className="text-gray-900 dark:text-gray-200 text-xs font-semibold">
                            {property.ListingKey}
                          </div>

                          <div className="text-gray-500 dark:text-gray-400 text-xs font-medium">
                            Status
                          </div>
                          <div className="text-gray-900 dark:text-gray-200 text-xs font-semibold">
                            {property.MlsStatus}
                          </div>

                          <div className="text-gray-500 dark:text-gray-400 text-xs font-medium">
                            Price
                          </div>
                          <div className="text-gray-900 dark:text-gray-200 text-xs font-semibold">
                            {property.ListPrice
                              ? `$${property.ListPrice.toLocaleString()}`
                              : "N/A"}
                          </div>

                          <div className="text-gray-500 dark:text-gray-400 text-xs font-medium">
                            Date Listed
                          </div>
                          <div className="text-gray-900 dark:text-gray-200 text-xs font-semibold">
                            {property.OriginalEntryTimestamp
                              ? new Date(
                                  property.OriginalEntryTimestamp
                                ).toLocaleDateString()
                              : "N/A"}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* No Data Message */}
                  {listingHistory.length === 0 && (
                    <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                      No listing history found for this address
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-6">
                  <div className="p-6 bg-gray-100 rounded-lg text-center">
                    <p className="text-gray-500 text-sm">Previous Price</p>
                    <p className="text-red-500 font-semibold text-lg">
                      {selectedProperty.ListPrice
                        ? `$${selectedProperty.ListPrice.toLocaleString()}`
                        : "Price on Request"}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Property Details Tabs */}
            <div className="w-full max-w-2xl mx-auto p-4 sm:p-6 bg-white rounded-lg shadow-sm">
              {/* Tabs */}
              <div className="flex border-b border-gray-200 mb-6">
                {["Key Facts", "Details", "Rooms"].map((tab) => (
                  <button
                    key={tab}
                    className={`px-4 py-3 flex-1 text-center border-b-2 text-sm font-medium transition-colors duration-200 ${
                      activeTab === tab
                        ? "border-red-600 text-red-600"
                        : "border-transparent text-gray-500 hover:text-gray-700"
                    }`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div className="bg-gray-50 rounded-lg p-2 sm:p-6">
                {/* Key Facts Tab */}
                {activeTab === "Key Facts" && (
                  <div>
                    <h2 className="text-lg sm:text-xl font-semibold text-gray-800 mb-4">
                      Key Facts
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        {
                          label: "Tax",
                          value: `${selectedProperty.TaxAnnualAmount} / ${selectedProperty.TaxYear}`,
                        },
                        {
                          label: "Listing Key",
                          value: selectedProperty.ListingKey,
                        },
                        {
                          label: "Property Type",
                          value: selectedProperty.PropertyType,
                        },
                        { label: "Data Source", value: "PROPTX" },
                        { label: "Building Age", value: "-" },
                        {
                          label: "Listing Brokerage",
                          value: "Coldwell Banker Access, Brokerage, Bala",
                        },
                        { label: "Size", value: selectedProperty.LotSizeUnits },
                        {
                          label: "Days on Site",
                          value: selectedProperty.HoldoverDays,
                        },
                        { label: "Parking", value: "-" },
                        {
                          label: "Added to Search Homes",
                          value: selectedProperty.ModificationTimestamp
                            ? new Date(selectedProperty.OriginalEntryTimestamp)
                                .toISOString()
                                .split("T")[0]
                            : "Unknown",
                        },
                        {
                          label: "Basement",
                          value: selectedProperty.Basement
                            ? selectedProperty.Basement.join(", ")
                            : "Unknown",
                        },
                        {
                          label: "Updated on",
                          value: selectedProperty.ModificationTimestamp
                            ? new Date(selectedProperty.ModificationTimestamp)
                                .toISOString()
                                .split("T")[0]
                            : "Unknown",
                        },
                      ].map((item, index) => (
                        <div key={index} className="flex items-start">
                          <span className="text-sm font-medium text-gray-600 min-w-[140px]">
                            {item.label}
                          </span>
                          <span className="text-sm text-gray-800 ml-2 break-words flex-1">
                            {item.value || "N/A"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Details Tab */}
                {activeTab === "Details" && (
                  <div>
                    <h2 className="text-lg sm:text-xl font-semibold text-gray-800 mb-4">
                      Details
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        {
                          label: "Property Type",
                          value: selectedProperty.PropertyType,
                        },
                        {
                          label: "Style",
                          value: selectedProperty.ArchitecturalStyle,
                        },
                        {
                          label: "Fronting on",
                          value: selectedProperty.FrontingOn,
                        },
                        {
                          label: "Community",
                          value: selectedProperty.Community,
                        },
                        {
                          label: "Municipality",
                          value: selectedProperty.Municipality,
                        },
                        {
                          label: "Bedrooms",
                          value: selectedProperty.BedroomsTotal || 1,
                        },
                        {
                          label: "Bathrooms",
                          value: selectedProperty.BathroomsTotalInteger,
                        },
                        {
                          label: "Basement Type",
                          value: selectedProperty.BasementType || "Unknown",
                        },
                        {
                          label: "Kitchens",
                          value: selectedProperty.KitchensTotal,
                        },
                        { label: "Rooms", value: selectedProperty.RoomsTotal },
                        {
                          label: "Fireplace",
                          value: selectedProperty.FireplaceYN ? "Yes" : "No",
                        },
                        { label: "Cooling", value: selectedProperty.Cooling },
                        {
                          label: "Heating Type",
                          value: selectedProperty.HeatingType,
                        },
                        {
                          label: "Electricity",
                          value: selectedProperty.Electricity ? "Yes" : "No",
                        },
                        {
                          label: "Building Age",
                          value: selectedProperty.ApproximateAge,
                        },
                        {
                          label: "Structures",
                          value: selectedProperty.OtherStructures,
                        },
                        { label: "Driveway", value: selectedProperty.Driveway },
                        { label: "Garage", value: selectedProperty.GarageType },
                        {
                          label: "Parking Places",
                          value: selectedProperty.ParkingSpaces,
                        },
                        {
                          label: "Property Features",
                          value: selectedProperty.PropertyFeatures?.join(", "),
                        },
                        { label: "Sewer", value: selectedProperty.Sewer },
                        {
                          label: "Frontage",
                          value: selectedProperty.FrontageLength,
                        },
                        { label: "Depth", value: selectedProperty.LotDepth },
                        {
                          label: "Lot Size",
                          value: selectedProperty.LotSizeArea,
                        },
                        {
                          label: "Cross Street",
                          value: selectedProperty.CrossStreet,
                        },
                      ].map((item, index) => (
                        <div key={index} className="flex items-start">
                          <span className="text-sm font-medium text-gray-600 min-w-[140px]">
                            {item.label}
                          </span>
                          <span className="text-sm text-gray-800 ml-2 break-words flex-1">
                            {item.value || "N/A"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rooms Tab */}
                {activeTab === "Rooms" && (
                  <div>
                    <h2 className="text-lg sm:text-xl font-semibold text-gray-800 mb-4">
                      Rooms
                    </h2>
                    {propertyRooms.length > 0 ? (
                      <div className="space-y-4">
                        {propertyRooms
                          .sort((a, b) => a.Order - b.Order)
                          .map((room) => (
                            <div
                              key={room.RoomKey}
                              className="border border-gray-200 rounded-lg p-4 bg-white shadow-xs"
                            >
                              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-3">
                                <div>
                                  <h3 className="text-base font-semibold text-gray-800">
                                    {room.RoomType}
                                  </h3>
                                  {room.RoomDescription && (
                                    <p className="text-sm text-gray-600 mt-1">
                                      {room.RoomDescription}
                                    </p>
                                  )}
                                </div>
                                <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap sm:mt-1">
                                  {room.RoomLevel}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <h4 className="text-sm font-medium text-gray-700">
                                    Dimensions
                                  </h4>
                                  <div className="grid grid-cols-2 gap-2">
                                    {[
                                      {
                                        label: "Area",
                                        value: `${room.RoomArea} ${room.RoomAreaUnits}`,
                                      },
                                      {
                                        label: "Length",
                                        value: `${room.RoomLength} ${room.RoomLengthWidthUnits}`,
                                      },
                                      {
                                        label: "Width",
                                        value: `${room.RoomWidth} ${room.RoomLengthWidthUnits}`,
                                      },
                                      {
                                        label: "Dimensions",
                                        value: room.RoomDimensions,
                                      },
                                    ].map((item, index) => (
                                      <div key={index}>
                                        <span className="text-xs text-gray-500">
                                          {item.label}
                                        </span>
                                        <p className="text-sm font-medium text-gray-800">
                                          {item.value || "-"}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                <div className="space-y-2">
                                  <h4 className="text-sm font-medium text-gray-700">
                                    Features
                                  </h4>
                                  <div className="flex flex-wrap gap-2">
                                    {[
                                      room.RoomFeature1,
                                      room.RoomFeature2,
                                      room.RoomFeature3,
                                      ...(room.RoomFeatures || []),
                                    ]
                                      .filter(Boolean)
                                      .map((feature, index) => (
                                        <span
                                          key={index}
                                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                                        >
                                          {feature}
                                        </span>
                                      ))}
                                    {![
                                      room.RoomFeature1,
                                      room.RoomFeature2,
                                      room.RoomFeature3,
                                      ...(room.RoomFeatures || []),
                                    ].filter(Boolean).length && (
                                      <span className="text-sm text-gray-500">
                                        No features listed
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <svg
                          className="mx-auto h-12 w-12 text-gray-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1}
                            d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <h3 className="mt-2 text-sm font-medium text-gray-900">
                          No rooms information
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                          No room information available for this property.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Map */}
            <iframe
              className="w-full h-60 mt-4 rounded-md"
              src={`https://www.google.com/maps?q=${encodeURIComponent(
                selectedProperty.UnparsedAddress
              )}&output=embed`}
              allowFullScreen
              loading="lazy"
              title="Property Location"
            ></iframe>

            {/* Contact Form */}
            <ContactForm />

            {/* Mortgage Calculator */}
            <MortgageCalculator />
          </div>
        </div>
      )}

      {/* Full Screen Photo Gallery */}
      {showAllPhotos && allPropertyImages.length > 0 && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-[99999] flex flex-col">
          <div className="flex justify-between items-center p-4 bg-black bg-opacity-75">
            <button
              className="text-white text-lg"
              onClick={() => setShowAllPhotos(false)}
            >
              <FaTimes />
            </button>
            <span className="text-white">
              {currentFullScreenIndex + 1} of {allPropertyImages.length}
            </span>
            <div></div> {/* Spacer for alignment */}
          </div>

          <div className="flex-grow relative flex items-center justify-center">
            <div className="w-screen h-screen flex justify-center items-center overflow-hidden">
              <img
                src={allPropertyImages[currentFullScreenIndex].MediaURL}
                alt="Property"
                className="max-w-full max-h-full object-contain"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src =
                    "https://via.placeholder.com/800x600?text=Image+Not+Available";
                }}
              />
            </div>

            {allPropertyImages.length > 1 && (
              <>
                <button
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-3 rounded-full"
                  onClick={() =>
                    setCurrentFullScreenIndex((prev) =>
                      prev === 0 ? allPropertyImages.length - 1 : prev - 1
                    )
                  }
                >
                  <FaChevronLeft size={24} />
                </button>
                <button
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-3 rounded-full"
                  onClick={() =>
                    setCurrentFullScreenIndex((prev) =>
                      prev === allPropertyImages.length - 1 ? 0 : prev + 1
                    )
                  }
                >
                  <FaChevronRight size={24} />
                </button>
              </>
            )}
          </div>

          {allPropertyImages.length > 1 && (
            <div className="p-4 bg-black bg-opacity-75">
              <div className="flex space-x-2 overflow-x-auto justify-center">
                {allPropertyImages.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentFullScreenIndex(index)}
                    className={`flex-shrink-0 ${
                      index === currentFullScreenIndex
                        ? "ring-2 ring-orange-500"
                        : ""
                    }`}
                  >
                    <img
                      src={image.MediaURL}
                      alt=""
                      className="h-16 object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src =
                          "https://via.placeholder.com/100x75?text=Image+Not+Available";
                      }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SoldHomeSearch;
