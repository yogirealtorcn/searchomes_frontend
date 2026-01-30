import React, { useState, useEffect, useCallback, useMemo } from "react";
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
import { BathIcon } from "lucide-react";
import TimeDisplay from "../../SmallComponent/TimeDisplay";

// Simple cache implementation
const apiCache = new Map();

const ListingPage = () => {
  const [properties, setProperties] = useState([]);
  const [mediaData, setMediaData] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [propertyTypeFilter, setPropertyTypeFilter] = useState("Residential");
  const [priceRange, setPriceRange] = useState({ min: 500000, max: "" });
  const [allPropertyImages, setAllPropertyImages] = useState([]);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [currentFullScreenIndex, setCurrentFullScreenIndex] = useState(0);
  const [activeTab, setActiveTab] = useState("Key Facts");
  const itemsPerPage = 10;
  const [activeTabListingHistory, setActiveTabListingHistory] =
    useState("listing");
  const [propertyRooms, setPropertyRooms] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [listingHistory, setListingHistory] = useState([]);
  const [imageLoadingStates, setImageLoadingStates] = useState({});
  const [statusFilter, setStatusFilter] = useState("Active");

  const location = useLocation();
  const queryParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search]
  );
  const searchLocation = queryParams.get("location");

  const token =
    "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ2ZW5kb3IvdHJyZWIvODE0OSIsImF1ZCI6IkFtcFVzZXJzUHJkIiwicm9sZXMiOlsiQW1wVmVuZG9yIl0sImlzcyI6InByb2QuYW1wcmUuY2EiLCJleHAiOjI1MzQwMjMwMDc5OSwiaWF0IjoxNzQyNDg3MjI0LCJzdWJqZWN0VHlwZSI6InZlbmRvciIsInN1YmplY3RLZXkiOiI4MTQ5IiwianRpIjoiN2JmNTIzYzY5ZmEzYjliZiIsImN1c3RvbWVyTmFtZSI6InRycmViIn0.pdTKWIHU6PtOu6Qq1NHKJvgSU-yUEVrbqXSNmFG68RE";

  // Debounced filter handler
  const handleFilterChange = debounce(() => {
    setPage(1);
    fetchProperties(1);
  }, 500);

  useEffect(() => {
    handleFilterChange();
    return () => handleFilterChange.cancel();
  }, [searchLocation, propertyTypeFilter, priceRange, handleFilterChange]);

  const fetchWithCache = async (url, options) => {
    const cacheKey = `${url}-${JSON.stringify(options)}`;

    if (apiCache.has(cacheKey)) {
      return apiCache.get(cacheKey);
    }

    try {
      const response = await fetch(url, options);
      if (!response.ok)
        throw new Error(`HTTP error! Status: ${response.status}`);
      const data = await response.json();
      apiCache.set(cacheKey, data);
      return data;
    } catch (error) {
      console.error("Fetch error:", error);
      throw error;
    }
  };

  const fetchAllImagesForProperty = async (listingKey) => {
    const cacheKey = `images-${listingKey}`;
    if (apiCache.has(cacheKey)) {
      return apiCache.get(cacheKey);
    }

    try {
      const data = await fetchWithCache(
        `https://backend-theta-rust-73.vercel.app/api/proxy/Media?$filter=ResourceRecordKey eq '${listingKey}'`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const uniqueImages = data.value.reduce((acc, current) => {
        const baseKey = current.MediaKey.split("-")[0];
        const exists = acc.some(
          (item) => item.MediaKey.split("-")[0] === baseKey
        );
        if (!exists) {
          const allVersions = data.value.filter((item) =>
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

      apiCache.set(cacheKey, uniqueImages);
      return uniqueImages;
    } catch (error) {
      console.error("Error fetching property images:", error);
      return [];
    }
  };

  const fetchPropertyRooms = async (listingKey) => {
    const cacheKey = `rooms-${listingKey}`;
    if (apiCache.has(cacheKey)) {
      setPropertyRooms(apiCache.get(cacheKey));
      return;
    }

    try {
      const data = await fetchWithCache(
        `https://backend-theta-rust-73.vercel.app/api/proxy/PropertyRooms?$filter=ListingKey eq '${listingKey}'`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const rooms = data.value || [];
      apiCache.set(cacheKey, rooms);
      setPropertyRooms(rooms);
    } catch (error) {
      console.error("Error fetching property rooms:", error);
      setPropertyRooms([]);
    }
  };

  const handlePropertyClick = async (property) => {
    setSelectedProperty(property);
    const [images] = await Promise.all([
      fetchAllImagesForProperty(property.ListingKey),
      fetchPropertyRooms(property.ListingKey),
    ]);
    setAllPropertyImages(images);
    setCurrentFullScreenIndex(0);
    await fetchListingHistoryByAddress(property.UnparsedAddress);
  };

  const fetchProperties = useCallback(
    async (page) => {
      setLoading(true);
      try {
        let filterParts = [`TransactionType eq 'For Sale'`];

        if (searchLocation) {
          filterParts.push(
            `(contains(City, '${searchLocation}') or contains(CityRegion, '${searchLocation}') or contains(CrossStreet, '${searchLocation}') or contains(UnparsedAddress, '${searchLocation}') or contains(PostalCode, '${searchLocation}'))`
          );
        }

        if (propertyTypeFilter !== "All") {
          const propertyTypeValue =
            propertyTypeFilter === "Commercial"
              ? "Commercial"
              : "Residential Freehold";
          filterParts.push(`PropertyType eq '${propertyTypeValue}'`);
        }

        // Add status filter
        if (statusFilter !== "All") {
          if (statusFilter === "Active") {
            filterParts.push(`MlsStatus eq 'New'`);
          } else if (statusFilter === "Pending") {
            filterParts.push(`MlsStatus eq 'Pending'`);
          } else if (statusFilter === "Sold") {
            filterParts.push(`MlsStatus eq 'Sold'`);
          } else if (statusFilter === "Terminated") {
            filterParts.push(`MlsStatus eq 'Terminated'`);
          } else if (statusFilter === "Suspend") {
            filterParts.push(`MlsStatus eq 'Terminated'`);
          }
        }

        if (priceRange.min !== "" || priceRange.max !== "") {
          if (priceRange.min !== "" && priceRange.max !== "") {
            filterParts.push(
              `ListPrice ge ${priceRange.min} and ListPrice le ${priceRange.max}`
            );
          } else if (priceRange.min !== "") {
            filterParts.push(`ListPrice ge ${priceRange.min}`);
          } else if (priceRange.max !== "") {
            filterParts.push(`ListPrice le ${priceRange.max}`);
          }
        }

        const filter =
          filterParts.length > 0 ? `&$filter=${filterParts.join(" and ")}` : "";
        const cacheKey = `properties-${page}-${filter}`;

        // Rest of the fetchProperties function remains the same...
        // Check cache first
        if (apiCache.has(cacheKey)) {
          const cachedData = apiCache.get(cacheKey);
          setProperties(cachedData.properties);
          setMediaData(cachedData.mediaData);
          setHasMore(cachedData.hasMore);
          setLoading(false);
          return;
        }

        const propertyResponse = await fetchWithCache(
          `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$top=${itemsPerPage}&$skip=${
            (page - 1) * itemsPerPage
          }${filter}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const propertyData = propertyResponse.value;
        setProperties(propertyData);
        setHasMore(propertyData.length === itemsPerPage);

        // Fetch media in parallel
        const mediaRequests = propertyData.map((property) =>
          fetchWithCache(
            `https://backend-theta-rust-73.vercel.app/api/proxy/Media?$filter=ResourceRecordKey eq '${property.ListingKey}'`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
            }
          ).then((mediaData) => ({
            [property.ListingKey]: mediaData.value,
          }))
        );

        const mediaResults = await Promise.all(mediaRequests);
        const mediaMap = mediaResults.reduce(
          (acc, curr) => ({ ...acc, ...curr }),
          {}
        );

        setMediaData(mediaMap);

        // Cache the response
        apiCache.set(cacheKey, {
          properties: propertyData,
          mediaData: mediaMap,
          hasMore: propertyData.length === itemsPerPage,
        });
      } catch (error) {
        console.error("Error fetching properties:", error);
      } finally {
        setLoading(false);
      }
    },
    [
      token,
      searchLocation,
      propertyTypeFilter,
      priceRange,
      itemsPerPage,
      statusFilter,
    ] // Add statusFilter to dependencies
  );

  useEffect(() => {
    fetchProperties(page);
  }, [page, fetchProperties]);

  // Scroll to top when page changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  const handlePriceChange = (e, type) => {
    const value = e.target.value === "" ? "" : parseInt(e.target.value);
    setPriceRange((prev) => ({
      ...prev,
      [type]: value,
    }));
  };

  // Fetch listing by address

  const fetchListingHistoryByAddress = async (address) => {
    try {
      const response = await fetch(
        `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$filter=contains(UnparsedAddress, '${address}')`,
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
      setListingHistory(data.value || []);
    } catch (error) {
      console.error("Error fetching listing history:", error);
      setListingHistory([]);
    }
  };

  // Lazy loaded components
  const MortgageCalculator = React.lazy(() => import("./MortgageCalculator"));
  const ContactForm = React.lazy(() => import("../../contact/contactForm"));

  return (
    <div className="p-6">
      {/* <h1 className="text-2xl font-bold mb-4">
        {searchLocation
          ? `Properties for sale matching "${searchLocation}"`
          : "All Properties for Sale"}
      </h1> */}

      {/* Filter Section */}
      <div className="md:flex hidden bg-white p-4 -mt-10 rounded-lg shadow-md mb-2">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Property type
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-md"
              value={propertyTypeFilter}
              onChange={(e) => setPropertyTypeFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="Residential">Residential</option>
              <option value="Commercial">Commercial</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-md"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="Active">Active</option>
              {/* <option value="Pending">Pending</option> */}
              <option value="Sold">Sold</option>
              <option value="Terminated">Terminated</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Price Range
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min"
                className="w-full p-2 border border-gray-300 rounded-md"
                value={priceRange.min}
                onChange={(e) => handlePriceChange(e, "min")}
              />
              <span className="flex items-center">-</span>
              <input
                type="number"
                placeholder="Max"
                className="w-full p-2 border border-gray-300 rounded-md"
                value={priceRange.max}
                onChange={(e) => handlePriceChange(e, "max")}
              />
            </div>
          </div>

          <div className="flex items-end">
            <button
              className="w-full bg-orange-500 text-white p-2 rounded-md hover:bg-orange-600 transition-colors"
              onClick={() => {
                setPage(1);
                fetchProperties(1);
              }}
            >
              Apply Filters
            </button>
          </div>
        </div>
      </div>

      {/* Mobile filter button */}
      <div className="md:hidden fixed bottom-6 right-6 z-[99999]">
        <button
          onClick={() => setShowFilters(true)}
          className="bg-orange-500 text-white p-4 rounded-full shadow-lg hover:bg-orange-600 transition-colors"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
            />
          </svg>
        </button>
      </div>

      {/* Filter Drawer */}
      <div
        className={`fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity duration-300 ${
          showFilters ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`absolute right-0 top-0 h-full w-4/5 max-w-sm bg-white shadow-xl transform transition-transform duration-300 ${
            showFilters ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="p-4 mt-24 h-full flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Filters</h2>
              <button
                onClick={() => setShowFilters(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="flex-grow overflow-y-auto">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Property Type
                </label>
                <select
                  className="w-full p-2 border border-gray-300 rounded-md"
                  value={propertyTypeFilter}
                  onChange={(e) => setPropertyTypeFilter(e.target.value)}
                >
                  <option value="All">All</option>
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  className="w-full p-2 border border-gray-300 rounded-md"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All</option>
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Sold">Sold</option>
                  <option value="Terminated">Terminated</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price Range
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="Min (500,000)"
                    className="w-full p-2 border border-gray-300 rounded-md"
                    value={priceRange.min}
                    onChange={(e) => handlePriceChange(e, "min")}
                    min="500000"
                    step="10000"
                  />
                  <span className="flex items-center">-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    className="w-full p-2 border border-gray-300 rounded-md"
                    value={priceRange.max}
                    onChange={(e) => handlePriceChange(e, "max")}
                    min={priceRange.min || "500000"}
                    step="10000"
                  />
                </div>
              </div>
            </div>

            <div className="mt-auto pt-4 border-t">
              <button
                className="w-full bg-orange-500 text-white p-3 rounded-md hover:bg-orange-600 transition-colors"
                onClick={() => {
                  setPage(1);
                  fetchProperties(1);
                  setShowFilters(false);
                }}
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      </div>

      {properties.length === 0 && !loading && (
        <p className="text-center text-gray-500">
          No properties found matching your search.
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-2 sm:mt-0">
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
                  className={`w-full h-full object-cover ${
                    imageLoadingStates[property.ListingKey]
                      ? "opacity-0"
                      : "opacity-100"
                  } transition-opacity duration-300`}
                  loading="lazy"
                  onLoad={() => handleImageLoad(property.ListingKey)}
                  onError={() => handleImageError(property.ListingKey)}
                />
              ) : (
                <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400 text-xs sm:text-sm">
                  Loading Image
                </div>
              )}

              {/* Timestamp and Property Type */}
              <div className="absolute bottom-2 left-2 flex items-center gap-2">
                {/* <span className="bg-gray-900 text-white text-[8px] px-2 py-0.5 rounded-full font-medium">
                                {property.PropertyType?.startsWith("Residential")
                                  ? "For Sale"
                                  : property.PropertyType || "N/A"}
                              </span> */}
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
                {property.BathroomsTotal || 1} Bath &bull;{" "}
                {property.LivingArea
                  ? `${property.LivingArea} Sqft.`
                  : "Size N/A"}
              </p>

              <p className="text-xs sm:text-sm text-gray-500">
                {property.UnparsedAddress}, {property.CountyOrParish}
              </p>
            </div>
          </div>
        ))}
      </div>

      {properties.length > 0 && (
        <div className="flex justify-center mt-6 gap-4">
          <button
            className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg disabled:opacity-50"
            onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
            disabled={page === 1 || loading}
          >
            Previous
          </button>
          <button
            className="px-4 py-2 bg-orange-400 text-white rounded-lg disabled:opacity-50"
            onClick={() => setPage((prev) => prev + 1)}
            disabled={!hasMore || loading}
          >
            Next
          </button>
        </div>
      )}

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

            {/* Price & Location */}
            <h2 className="text-2xl font-bold my-4 text-gray-900">
              {selectedProperty.ListPrice
                ? `$${selectedProperty.ListPrice.toLocaleString()}`
                : "Price on Request"}
            </h2>

            {/* Property Details Grid */}
            <p className="text-sm sm:text-base md:text-lg text-gray-800 font-semibold flex items-center gap-1 sm:gap-2">
              <FaMapMarkerAlt className="text-red-500" />
              {selectedProperty.UnparsedAddress},{" "}
              {selectedProperty.CountyOrParish} {selectedProperty.PostalCode}
            </p>

            {/* Property Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 gap-3 text-gray-700 text-xs sm:text-sm md:text-base lg:text-lg mt-6">
              <p className="flex items-center gap-1 sm:gap-2">
                <FaBed /> {selectedProperty.BedroomsTotal || 1} Bed
              </p>
              <p className="flex items-center gap-1 sm:gap-2">
                <BathIcon /> {selectedProperty.BathroomsTotalInteger || 1} Bath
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
                <FaTag /> {selectedProperty.TransactionType || "N/A"}
              </p>
              <p className="flex items-center gap-1 sm:gap-2">
                <FaMoneyBillWave /> {selectedProperty.TaxAnnualAmount || "N/A"}
              </p>
              <p className="flex items-center gap-1 sm:gap-2">
                <FaHome />{" "}
                {selectedProperty?.LivingAreaRange
                  ? `${selectedProperty.LivingAreaRange} sqft`
                  : "N/A"}
              </p>
            </div>

            <div className="w-full max-w-4xl mx-auto bg-white shadow-lg rounded-xl p-6 mt-6">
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

              {/* Listing History */}
              {activeTabListingHistory === "listing" ? (
                <div className="mt-6 space-y-4">
                  {/** Sort the listingHistory by date (latest first) */}
                  {listingHistory
                    .slice()
                    .sort(
                      (a, b) =>
                        new Date(b.OriginalEntryTimestamp).getTime() -
                        new Date(a.OriginalEntryTimestamp).getTime()
                    )
                    .map((property, index) => (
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

            <div className="w-full max-w-2xl mx-auto p-4 sm:p-6 bg-white rounded-lg shadow-sm mt-6">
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
                          label: "Added to Searchomes",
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
                          value: selectedProperty.BuildingAge,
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

            <iframe
              className="w-full h-60 mt-6 rounded-md"
              src={`https://www.google.com/maps?q=${encodeURIComponent(
                selectedProperty.UnparsedAddress
              )}&output=embed`}
              allowFullScreen
              loading="lazy"
              title="Property Location"
            ></iframe>

            <React.Suspense fallback={<div>Loading contact form...</div>}>
              <ContactForm />
            </React.Suspense>

            <React.Suspense fallback={<div>Loading calculator...</div>}>
              <MortgageCalculator />
            </React.Suspense>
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
            <div></div>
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

export default ListingPage;
