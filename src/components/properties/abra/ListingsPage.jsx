import PropertyCard from "./PropertyCard";
import { FilterDrawer, ListingPagination, ListingSkeletonGrid, ListingState, ListingToolbar } from "../ListingResults";
import { propertyPath } from "../../../utils/propertyUrl";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate} from "react-router-dom";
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
import { BathIcon } from "lucide-react";
import { API_BASE_URL } from "../../../config";
import { authFetch, getUserToken } from "../../../utils/authFetch";
import InterestedButton from "../InterestedButton";
import { trackPropertyClick } from "../../../utils/trackEvent";
import GatedAddress from "../../../components/gated/GatedAddress";
import GatedPrice from "../../../components/gated/GatedPrice";
import PropertyViewCount from "../../SmallComponent/PropertyViewCount";
import PriceRangeFilter, { appendPriceRangeFilter } from "../../../components/gated/PriceRangeFilter";
import SearchResultsHeader from "../../SmallComponent/SearchResultsHeader";
import { useClassificationBadges } from "../../../hooks/useClassificationBadges";
import { useAuth } from "../../../context/AuthContext";
import { useDebouncedValue, useFilteredPageLoad } from "../../../hooks/useAutoFilters";
import { listingBathrooms, listingBedrooms } from "../../../utils/listingCounts";

// Simple cache implementation
const apiCache = new Map();

const ListingPage = () => {
  const { hasAccess, openSignup } = useAuth();
  const navigate = useNavigate();
  const [priceRange, setPriceRange] = useState({ min: "", max: "" });
  const appliedPriceRange = useDebouncedValue(priceRange);
  const latestRequest = useRef(0);
  const [properties, setProperties] = useState([]);
  const [totalHomesForSale, setTotalHomesForSale] = useState(null);
  const [mediaData, setMediaData] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [propertyTypeFilter, setPropertyTypeFilter] = useState("Residential");
  const [allPropertyImages, setAllPropertyImages] = useState([]);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [currentFullScreenIndex, setCurrentFullScreenIndex] = useState(0);
  const [activeTab, setActiveTab] = useState("Key Facts");
  const itemsPerPage = 25;
  const [activeTabListingHistory, setActiveTabListingHistory] =
    useState("listing");
  const [propertyRooms, setPropertyRooms] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [listingHistory, setListingHistory] = useState([]);
  const [statusFilter, setStatusFilter] = useState("Active");

  const location = useLocation();
  const queryParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search]
  );
  const searchLocation = queryParams.get("location");

  const listingKeys = useMemo(
    () => properties.map((p) => p.ListingKey).filter(Boolean),
    [properties]
  );
  const classificationBadges = useClassificationBadges(listingKeys);

  useEffect(() => {
    apiCache.clear();
  }, [hasAccess]);

  const fetchWithCache = async (url, options) => {
    const cacheKey = `${getUserToken()}:${url}-${JSON.stringify(options)}`;

    if (apiCache.has(cacheKey)) {
      return apiCache.get(cacheKey);
    }

    try {
      const response = await authFetch(url, options);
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
        `${API_BASE_URL}/api/proxy/Media?$filter=ResourceRecordKey eq '${listingKey}'`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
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
        `${API_BASE_URL}/api/proxy/PropertyRooms?$filter=ListingKey eq '${listingKey}'`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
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

  
  const handlePriceChange = (e, type) => {
    const value = e.target.value;
    setPriceRange((prev) => ({ ...prev, [type]: value }));
  };

  const handlePropertyClick = (property) => {
    if (!property?.ListingKey) return;
    trackPropertyClick(property, { gated: !hasAccess });
    if (!hasAccess) {
      openSignup(property); // unlock form on listing page
      return;
    }
    navigate(propertyPath(property));
  };

  
  const fetchProperties = async (page) => {
      const requestId = ++latestRequest.current;
      const isStale = () => requestId !== latestRequest.current;
      { setLoadError(false); setLoading(true); }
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

        appendPriceRangeFilter(filterParts, appliedPriceRange, hasAccess);

        const filter =
          filterParts.length > 0 ? `&$filter=${filterParts.join(" and ")}` : "";
        const cacheKey = `properties-${page}-${filter}`;
        const countCacheKey = `count-${filter}`;

        try {
          let totalCount = apiCache.get(countCacheKey);
          if (totalCount == null) {
            const countResponse = await fetchWithCache(
              `${API_BASE_URL}/api/proxy/Property?$count=true&$top=0${filter}`,
              {
                method: "GET",
                headers: {
                  "Content-Type": "application/json",
                },
              }
            );
            totalCount = Number(countResponse["@odata.count"]) || 0;
            apiCache.set(countCacheKey, totalCount);
          }
          if (isStale()) return;
          setTotalHomesForSale(totalCount);
        } catch (countError) {
          if (!isStale()) setTotalHomesForSale(null);
          console.error("Error fetching total homes count:", countError);
        }

        // Rest of the fetchProperties function remains the same...
        if (isStale()) return;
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
          `${API_BASE_URL}/api/proxy/Property?$top=${itemsPerPage}&$skip=${
            (page - 1) * itemsPerPage
          }${filter}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        if (isStale()) return;
        const propertyData = propertyResponse.value || [];
        setProperties(propertyData);
        setHasMore(propertyData.length === itemsPerPage);

        const mediaRequests = propertyData.map((property) =>
          fetchWithCache(
            `${API_BASE_URL}/api/proxy/Media?$filter=ResourceRecordKey eq '${property.ListingKey}'`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
              },
            }
          ).then((mediaData) => ({
            [property.ListingKey]: mediaData.value,
          }))
        );

        const mediaResults = await Promise.all(mediaRequests);
        if (isStale()) return;
        const mediaMap = mediaResults.reduce(
          (acc, curr) => ({ ...acc, ...curr }),
          {}
        );

        setMediaData(mediaMap);

        apiCache.set(cacheKey, {
          properties: propertyData,
          mediaData: mediaMap,
          hasMore: propertyData.length === itemsPerPage,
        });
      } catch (error) {
        if (!isStale()) setLoadError(true);
        console.error("Error fetching properties:", error);
      } finally {
        if (!isStale()) setLoading(false);
      }
  };

  useFilteredPageLoad({
    page,
    setPage,
    filterKey: JSON.stringify([
      searchLocation,
      propertyTypeFilter,
      statusFilter,
      appliedPriceRange,
      hasAccess,
    ]),
    load: fetchProperties,
  });

  // Scroll to top when page changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);

  // Fetch listing by address

  const fetchListingHistoryByAddress = async (address) => {
    try {
      const response = await authFetch(
        `${API_BASE_URL}/api/proxy/Property?$filter=contains(UnparsedAddress, '${address}')`,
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
      setListingHistory(data.value || []);
    } catch (error) {
      console.error("Error fetching listing history:", error);
      setListingHistory([]);
    }
  };

  // Lazy loaded components
  const MortgageCalculator = React.lazy(() => import("./MortgageCalculator"));

  return (
    <div className="p-4 sm:p-6">
      {/* <h1 className="text-2xl font-bold mb-4">
        {searchLocation
          ? `Properties for sale matching "${searchLocation}"`
          : "All Properties for Sale"}
      </h1> */}

      {/* Filter Section */}
      <div className="md:flex hidden bg-white p-4 -mt-2 rounded-lg shadow-md mb-2">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

          <PriceRangeFilter
            priceRange={priceRange}
            onChange={handlePriceChange}
          />

        </div>
      </div>

      <FilterDrawer open={showFilters} onClose={() => setShowFilters(false)} subtitle="For Sale" onReset={() => { setPropertyTypeFilter("Residential"); setStatusFilter("Active"); setPriceRange({ min: "", max: "" }); }}>
              <div className="mb-4">
                <label htmlFor="listingspage-filter-1" className="block text-sm font-medium text-gray-700 mb-1">
                  Property Type
                </label>
                <select id="listingspage-filter-1"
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
                <label htmlFor="listingspage-filter-2" className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select id="listingspage-filter-2"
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

              <PriceRangeFilter
                priceRange={priceRange}
                onChange={handlePriceChange}
                mobile
              />
      </FilterDrawer>

      <ListingToolbar onOpenFilters={() => setShowFilters(true)} filtersOpen={showFilters}>
        <SearchResultsHeader
          count={loadError ? null : totalHomesForSale}
          loading={loading && totalHomesForSale == null}
          showLabel
          location={searchLocation || ""}
        />
      </ListingToolbar>

      {loading && properties.length === 0 ? <ListingSkeletonGrid /> : null}
      {!loading && loadError && properties.length === 0 ? (
        <ListingState
          tone="error"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => fetchProperties(page)}
        />
      ) : null}
      {properties.length === 0 && !loading && !loadError && (
        <ListingState
          title="No homes for sale found"
          message="No sale properties match your search."
          actionLabel={propertyTypeFilter !== "Residential" || statusFilter !== "Active" || priceRange.min || priceRange.max ? "Reset filters" : undefined}
          onAction={() => { setPropertyTypeFilter("Residential"); setStatusFilter("Active"); setPriceRange({ min: "", max: "" }); }}
        />
      )}

      <div className="listing-grid">
        {properties.map((property) => (
          <PropertyCard
            key={property.ListingKey}
            property={property}
            imageUrl={mediaData[property.ListingKey]?.[0]?.MediaURL}
            imageLoading={loading && !mediaData[property.ListingKey]}
            onClick={handlePropertyClick}
            badge={classificationBadges[property.ListingKey]}
          />
        ))}
      </div>

      {properties.length > 0 && (
        <ListingPagination
          page={page}
          hasMore={hasMore}
          loading={loading}
          onPrev={() => setPage((prev) => Math.max(prev - 1, 1))}
          onNext={() => setPage((prev) => prev + 1)}
        />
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
                    className="text-[#397DCD] font-medium"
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
              <GatedPrice price={selectedProperty.ListPrice} property={selectedProperty} className="font-semibold text-black" />
            </h2>
            <PropertyViewCount property={selectedProperty} size="md" className="mb-2" />

            {/* Property Details Grid */}
            <p className="text-sm sm:text-base md:text-lg text-gray-800 font-semibold flex items-center gap-1 sm:gap-2">
              <FaMapMarkerAlt className="text-[#397DCD]" />
              <GatedAddress address={selectedProperty.UnparsedAddress} publicAddress={selectedProperty.publicAddress} county={selectedProperty.CountyOrParish} className="text-xs sm:text-sm text-gray-500" /> {selectedProperty.PostalCode}
            </p>

            {/* Property Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 gap-3 text-gray-700 text-xs sm:text-sm md:text-base lg:text-lg mt-6">
              <p className="flex items-center gap-1 sm:gap-2">
                <FaBed /> {listingBedrooms(selectedProperty)} Bed
              </p>
              <p className="flex items-center gap-1 sm:gap-2">
                <BathIcon /> {listingBathrooms(selectedProperty)} Bath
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
                      ? "border-b-2 border-[#397DCD] text-[#397DCD] font-semibold"
                      : "text-gray-600 hover:text-[#397DCD]"
                  }`}
                  onClick={() => setActiveTabListingHistory("listing")}
                >
                  Listing History
                </button>
                <button
                  className={`flex-1 py-3 text-sm sm:text-base transition-all duration-200 ${
                    activeTabListingHistory === "price"
                      ? "border-b-2 border-[#397DCD] text-[#397DCD] font-semibold"
                      : "text-gray-600 hover:text-[#397DCD]"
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
                                  <GatedPrice price={property.ListPrice} property={property} className="font-semibold text-black" />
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
                              <GatedPrice price={property.ListPrice} property={property} className="font-semibold text-black" />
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
                    <p className="text-[#397DCD] font-semibold text-lg">
                      <GatedPrice price={selectedProperty.ListPrice} property={selectedProperty} className="font-semibold text-black" />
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
                        ? "border-[#24558F] text-[#24558F]"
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
                          value: String(listingBedrooms(selectedProperty)),
                        },
                        {
                          label: "Bathrooms",
                          value: String(listingBathrooms(selectedProperty)),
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

            <InterestedButton property={selectedProperty} />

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
                        ? "ring-2 ring-[#397DCD]"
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
