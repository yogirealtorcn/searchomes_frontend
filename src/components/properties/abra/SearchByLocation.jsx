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
import MortgageCalculator from "./MortgageCalculator";
import ContactForm from "../../contact/contactForm";
import { BathIcon } from "lucide-react";
import TimeDisplay from "../../SmallComponent/TimeDisplay";

const SearchByLocation = () => {
  const [properties, setProperties] = useState([]);
  const [mediaData, setMediaData] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [allPropertyImages, setAllPropertyImages] = useState([]);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [currentFullScreenIndex, setCurrentFullScreenIndex] = useState(0);
  const [activeTab, setActiveTab] = useState("Key Facts");
  const [activeTabListingHistory, setActiveTabListingHistory] =
    useState("listing");
  const [propertyRooms, setPropertyRooms] = useState([]);
  const [imageLoadingStates, setImageLoadingStates] = useState({});
  const [listingHistory, setListingHistory] = useState([]);
  const mediaDataCache = useRef({});
  const observerRef = useRef(null);
  const propertyCardRefs = useRef({});

  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const searchLocation = decodeURIComponent(queryParams.get("location") || "");

  const token = "your-auth-token";

  const normalizeAddress = (address) => {
    if (!address) return "";
    return address
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  };

  const hasMinimumWordMatches = (searchQuery, address) => {
    const searchWords = normalizeAddress(searchQuery).split(" ");
    const addressWords = normalizeAddress(address).split(" ");

    const matchedWords = searchWords.filter(
      (word) =>
        word.length > 2 &&
        addressWords.some((addrWord) => addrWord.includes(word))
    );

    return matchedWords.length >= Math.min(3, searchWords.length);
  };

  const isExactMatch = (searchQuery, address) => {
    const normalizedSearch = normalizeAddress(searchQuery);
    const normalizedAddress = normalizeAddress(address);

    if (normalizedAddress.includes(normalizedSearch)) {
      return true;
    }

    const streetTypeMap = {
      st: "street",
      ave: "avenue",
      rd: "road",
      dr: "drive",
      ln: "lane",
      blvd: "boulevard",
      ct: "court",
    };

    const searchParts = normalizedSearch.split(" ");
    const addressParts = normalizedAddress.split(" ");

    const normalizedSearchParts = searchParts.map(
      (part) => streetTypeMap[part] || part
    );
    const normalizedAddressParts = addressParts.map(
      (part) => streetTypeMap[part] || part
    );

    let searchIndex = 0;
    for (let i = 0; i < normalizedAddressParts.length; i++) {
      if (
        normalizedAddressParts[i].includes(normalizedSearchParts[searchIndex])
      ) {
        searchIndex++;
        if (searchIndex === normalizedSearchParts.length) {
          return true;
        }
      }
    }

    return false;
  };

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    try {
      if (!searchLocation) return;

      const exactMatchUrl = `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$filter=contains(UnparsedAddress, '${searchLocation}')`;
      const exactResponse = await fetch(exactMatchUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!exactResponse.ok)
        throw new Error(`HTTP error! Status: ${exactResponse.status}`);

      const exactData = await exactResponse.json();

      const exactMatches = exactData.value.filter((property) =>
        isExactMatch(searchLocation, property.UnparsedAddress)
      );

      if (exactMatches.length > 0) {
        setProperties(exactMatches);
        return;
      }

      const closeMatches = exactData.value.filter((property) =>
        hasMinimumWordMatches(searchLocation, property.UnparsedAddress)
      );

      if (closeMatches.length > 0) {
        setProperties(closeMatches);
        return;
      }

      const searchWords = searchLocation
        .split(/\s+/)
        .filter((word) => word.length > 0);

      const wordCombinations = [];
      for (let i = 0; i <= searchWords.length - 3; i++) {
        wordCombinations.push(searchWords.slice(i, i + 3).join(" "));
      }

      if (wordCombinations.length === 0) {
        setProperties(exactData.value || []);
        return;
      }

      const partialMatchPromises = wordCombinations.map((threeWordQuery) =>
        fetch(
          `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$filter=contains(UnparsedAddress, '${threeWordQuery}')`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        )
      );

      const partialResponses = await Promise.all(partialMatchPromises);
      const partialData = await Promise.all(
        partialResponses.map((res) => (res.ok ? res.json() : { value: [] }))
      );

      const combinedResults = partialData
        .flatMap((data) => data.value)
        .filter(
          (property, index, self) =>
            index ===
            self.findIndex((p) => p.ListingKey === property.ListingKey)
        );

      const finalResults = combinedResults.filter((property) =>
        hasMinimumWordMatches(searchLocation, property.UnparsedAddress)
      );

      setProperties(
        finalResults.length > 0 ? finalResults : exactData.value || []
      );
    } catch (error) {
      console.error("Error fetching properties:", error);
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, [searchLocation, token]);

  useEffect(() => {
    if (searchLocation) {
      fetchProperties();
    }
  }, [searchLocation, fetchProperties]);

  // Set up Intersection Observer for lazy loading
  useEffect(() => {
    if (properties.length > 0) {
      const initialLoadingStates = {};
      properties.forEach((property) => {
        initialLoadingStates[property.ListingKey] = true;
      });
      setImageLoadingStates(initialLoadingStates);

      observerRef.current = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const listingKey = entry.target.getAttribute("data-listing-key");
              if (listingKey && !mediaDataCache.current[listingKey]) {
                fetchMediaForProperty(listingKey);
              }
            }
          });
        },
        {
          rootMargin: "200px",
          threshold: 0.1,
        }
      );

      // Observe all property cards
      Object.values(propertyCardRefs.current).forEach((ref) => {
        if (ref) observerRef.current.observe(ref);
      });

      return () => {
        if (observerRef.current) {
          observerRef.current.disconnect();
        }
      };
    }
  }, [properties]);

  const fetchMediaForProperty = async (listingKey) => {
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
      mediaDataCache.current[listingKey] = mediaData.value;

      setMediaData((prev) => ({
        ...prev,
        [listingKey]: mediaData.value,
      }));
    } catch (error) {
      console.error("Error fetching media:", error);
      // Set placeholder image on error
      setMediaData((prev) => ({
        ...prev,
        [listingKey]: [
          {
            MediaURL:
              "https://via.placeholder.com/600x400?text=Image+Not+Available",
            ShortDescription: "Placeholder image",
          },
        ],
      }));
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
    if (!mediaItems || mediaItems.length === 0) {
      return [
        {
          MediaURL:
            "https://via.placeholder.com/600x400?text=Image+Not+Available",
          ShortDescription: "Placeholder image",
        },
      ];
    }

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
  };

  const handleImageLoad = (listingKey) => {
    setImageLoadingStates((prev) => ({
      ...prev,
      [listingKey]: false,
    }));
    // Force update to ensure image is shown
    setMediaData((prev) => ({ ...prev }));
  };

  const handleImageError = (listingKey) => {
    setImageLoadingStates((prev) => ({
      ...prev,
      [listingKey]: false,
    }));
    // Set placeholder image
    setMediaData((prev) => ({
      ...prev,
      [listingKey]: [
        {
          MediaURL:
            "https://via.placeholder.com/600x400?text=Image+Not+Available",
          ShortDescription: "Placeholder image",
        },
      ],
    }));
  };

  const fetchListingHistoryByAddress = async (address) => {
    try {
      const response = await fetch(
        `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$filter=contains(UnparsedAddress, '${address}')&$orderby=ModificationTimestamp desc`,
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

  const isValidUrl = (url) => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="p-6">
      {loading && <div className="loading-seekbar"></div>}

      {properties.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {properties.map((property) => (
            <div
              key={property.ListingKey}
              ref={(el) => (propertyCardRefs.current[property.ListingKey] = el)}
              className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden cursor-pointer border border-gray-200"
              onClick={() => handlePropertyClick(property)}
              data-listing-key={property.ListingKey}
            >
              <div className="w-full h-44 sm:h-52 md:h-56 relative">
                {imageLoadingStates[property.ListingKey] && (
                  <div className="absolute inset-0 bg-gray-200 animate-pulse rounded-t-lg"></div>
                )}

                {mediaData[property.ListingKey]?.[0]?.MediaURL &&
                isValidUrl(mediaData[property.ListingKey][0].MediaURL) ? (
                  <div className="relative w-full h-full">
                    <img
                      src={mediaData[property.ListingKey][0].MediaURL}
                      alt={`Property at ${property.UnparsedAddress}`}
                      className={`w-full h-full object-cover rounded-t-lg ${
                        imageLoadingStates[property.ListingKey]
                          ? "opacity-0"
                          : "opacity-100"
                      } transition-opacity duration-300`}
                      loading="lazy"
                      onLoad={() => handleImageLoad(property.ListingKey)}
                      onError={() => handleImageError(property.ListingKey)}
                    />

                    {/* Navigation buttons */}
                    {mediaData[property.ListingKey]?.length > 1 && (
                      <>
                        <button
                          className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-1 rounded-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            const currentImages =
                              mediaData[property.ListingKey];
                            const newIndex = currentImages.length - 1;
                            setMediaData((prev) => ({
                              ...prev,
                              [property.ListingKey]: [
                                ...currentImages.slice(1),
                                currentImages[0],
                              ],
                            }));
                          }}
                        >
                          <FaChevronLeft size={16} />
                        </button>
                        <button
                          className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-1 rounded-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            const currentImages =
                              mediaData[property.ListingKey];
                            setMediaData((prev) => ({
                              ...prev,
                              [property.ListingKey]: [
                                ...currentImages.slice(1),
                                currentImages[0],
                              ],
                            }));
                          }}
                        >
                          <FaChevronRight size={16} />
                        </button>
                      </>
                    )}

                    {/* Image counter */}
                  </div>
                ) : (
                  <div className="w-full h-full bg-gray-100 flex items-center justify-center rounded-t-lg">
                    <div className="text-gray-400 text-xs sm:text-sm">
                      No Image Available
                    </div>
                  </div>
                )}

                <div className="absolute bottom-2 left-2 flex items-center gap-2">
                  <span className="bg-gray-900 text-nowrap text-white text-[7px] px-2 py-0.5 rounded-full font-medium">
                    {property.PropertySubType || "N/A"}
                  </span>
                  <TimeDisplay timestamp={property.ModificationTimestamp} />
                </div>
              </div>

              <div className="p-3 sm:p-4 space-y-2">
                <h3 className="text-lg sm:text-xl font-semibold text-black">
                  {property.ListPrice
                    ? `$${property.ListPrice.toLocaleString()}`
                    : "Price on Request"}
                </h3>

                <p className="text-xs sm:text-sm text-gray-700">
                  {property.BedroomsTotal} Bed &bull;{" "}
                  {property.BathroomsTotalInteger} Bath
                </p>

                <p className="text-xs sm:text-sm text-gray-500">
                  {property.UnparsedAddress}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        !loading && (
          <div className="text-center py-10">
            <h3 className="text-lg font-medium text-gray-900">
              No properties found matching "{searchLocation}"
            </h3>
            <p className="mt-2 text-gray-600">
              We couldn't find any properties that match at least 3 words of
              your search. Please try a different search or check the spelling.
            </p>
          </div>
        )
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
            </div>

            <div className="w-full max-w-4xl mx-auto bg-white shadow-lg rounded-xl p-6">
              <h2 className="text-2xl font-bold my-4 text-gray-900">
                {selectedProperty.ListPrice
                  ? `$${selectedProperty.ListPrice.toLocaleString()}`
                  : "Price on Request"}
              </h2>
              <p className="text-sm sm:text-base md:text-lg text-gray-800 font-semibold flex items-center gap-1 sm:gap-2">
                <FaMapMarkerAlt className="text-red-500" />
                {selectedProperty.UnparsedAddress}
              </p>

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
                  <FaTag /> {selectedProperty.TransactionType || "N/A"}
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

            <div className="w-full max-w-4xl mx-auto bg-white shadow-lg rounded-xl p-6">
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

              {activeTabListingHistory === "listing" ? (
                <div className="mt-6 space-y-4">
                  {listingHistory.map((property, index) => (
                    <div key={property.ListingKey || index}>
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

            <div className="w-full max-w-2xl mx-auto p-4 sm:p-6 bg-white rounded-lg shadow-sm">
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

              <div className="bg-gray-50 rounded-lg p-2 sm:p-6">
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
              className="w-full h-60 mt-4 rounded-md"
              src={`https://www.google.com/maps?q=${encodeURIComponent(
                selectedProperty.UnparsedAddress
              )}&output=embed`}
              allowFullScreen
              loading="lazy"
              title="Property Location"
            ></iframe>

            <ContactForm />

            <MortgageCalculator />
          </div>
        </div>
      )}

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
        </div>
      )}
    </div>
  );
};

export default SearchByLocation;
