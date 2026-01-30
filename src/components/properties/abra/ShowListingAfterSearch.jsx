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

const ShowListingAfterSearch = () => {
  const [properties, setProperties] = useState([]);
  const [mediaData, setMediaData] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [propertyTypeFilter, setPropertyTypeFilter] = useState(
    "Residential Freehold"
  );

  const [statusFilter, setStatusFilter] = useState("New");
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
  const [bathFilter, setBathFilter] = useState("");
  // Add this new state for tracking touch events
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  const [priceRange, setPriceRange] = useState({
    min: searchLocation?.toLowerCase().includes("toronto") ? 350000 : 500000,
    max: "",
  });

  const GEOCODE_API =
    "https://maps.googleapis.com/maps/api/geocode/json?address=";
  const GOOGLE_MAPS_API_KEY = "AIzaSyDlKnAJi9hC3r16lY5FXqm7_zHOQ760yHk";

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
    bathFilter,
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
      const savedAddresses =
        JSON.parse(localStorage.getItem("savedAddresses") || "[]") || [];
      const currentSearch = searchLocation?.toLowerCase().trim();
      let filterParts = [];

      // Check for saved address match
      if (currentSearch) {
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

          if (!apiResponse.ok)
            throw new Error(`HTTP error! Status: ${apiResponse.status}`);

          const apiData = await apiResponse.json();

          if (!isPrefetch) {
            setProperties(apiData.value || []);
            setHasMore(false);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
          return;
        }
      }

      // If no saved address or first call, proceed with a normal fetch
      const sanitizedLocation = searchLocation?.replace(/'/g, "");

      if (sanitizedLocation) {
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

      if (bedFilter) {
        if (bedFilter === "5") {
          filterParts.push(`BedroomsTotal ge ${bedFilter}`);
        } else {
          filterParts.push(`BedroomsTotal eq ${bedFilter}`);
        }
      }

      if (bathFilter) {
        if (bathFilter === "5") {
          filterParts.push(`BathroomsTotalInteger ge ${bathFilter}`);
        } else {
          filterParts.push(`BathroomsTotalInteger eq ${bathFilter}`);
        }
      }
      // Apply property type filter
      if (propertyTypeFilter === "Residential") {
        filterParts.push(`(PropertyType eq 'Residential')`);
      } else if (propertyTypeFilter === "Detached") {
        filterParts.push(`PropertySubType eq 'Detached'`);
      } else if (propertyTypeFilter === "Multiplex") {
        filterParts.push(`PropertySubType eq 'Multiplex'`);
      } else if (propertyTypeFilter === "Condo") {
        filterParts.push(
          `(PropertySubType eq 'Condo' or PropertySubType eq 'Condo Townhouse' or  PropertySubType eq 'Condo Apartment')`
        );
      } else if (propertyTypeFilter === "Townhouse") {
        filterParts.push(`PropertySubType eq 'Townhouse'`);
      } else if (propertyTypeFilter === "Commercial") {
        filterParts.push(`PropertyType eq 'Commercial'`);
      } else {
        // Default case - exclude commercial properties
        filterParts.push(`PropertyType ne 'Commercial'`);
      }

      if (status.startsWith("For Sale")) {
        filterParts.push(`startswith(TransactionType, 'For Sale')`);
      } else if (status === "For Lease") {
        filterParts.push(`TransactionType eq 'For Lease'`);
      }

      // In your filter construction
      if (ageFilter && ageFilter !== "All") {
        const ageConditions = [];

        switch (ageFilter) {
          case "new":
            ageConditions.push(
              `ApproximateAge eq 'new'`,
              `ApproximateAge eq 'New'`
            );
            break;

          case "unknown":
            ageConditions.push(`ApproximateAge eq null`);
            break;

          case "0-5":
            ageConditions.push(
              `ApproximateAge eq '0-5'`,
              `ApproximateAge eq '0 to 5'`,
              `ApproximateAge eq '0-5 years'`
            );
            break;

          case "0-20":
            ageConditions.push(
              `ApproximateAge eq '0-20'`,
              `ApproximateAge eq '0 to 20'`,
              `ApproximateAge eq '0-20 years'`,
              `contains(ApproximateAge, '0-20')`,
              `contains(ApproximateAge, 'to 20')`,
              `contains(ApproximateAge, '-20')`,
              `contains(ApproximateAge, '20')`
            );
            break;

          default:
            const [min, max] = ageFilter.split("-").map(Number);
            if (!isNaN(min)) {
              if (max) {
                ageConditions.push(
                  `ApproximateAge eq '${min}-${max}'`,
                  `ApproximateAge eq '${min} to ${max}'`,
                  `ApproximateAge eq '${min}-${max} years'`,
                  `contains(ApproximateAge, '${min}-${max}')`,
                  `contains(ApproximateAge, 'to ${max}')`,
                  `contains(ApproximateAge, '${max}')`
                );
              } else {
                ageConditions.push(
                  `ApproximateAge eq '${min}+'`,
                  `ApproximateAge eq '${min}+ years'`
                );
              }
            }
        }

        if (ageConditions.length > 0) {
          filterParts.push(`(${ageConditions.join(" or ")})`);
        }
      }

      // Apply status filter
      if (statusFilter !== "All") {
        const statusMap = {
          Active: "New",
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

      if (!response.ok)
        throw new Error(`HTTP error! Status: ${response.status}`);

      const data = await response.json();

      if (!isPrefetch) {
        if (pageNum === 1) {
          // First page - replace existing properties
          setProperties(
            (data.value || []).map((p) => ({ ...p, currentImageIndex: 0 }))
          );
        } else {
          // Subsequent pages - append new properties with deduplication
          setProperties((prev) => {
            const existingKeys = new Set(prev.map((p) => p.ListingKey));
            const newProperties = (data.value || [])
              .filter((property) => !existingKeys.has(property.ListingKey))
              .map((p) => ({ ...p, currentImageIndex: 0 }));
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
      bedFilter,
      bathFilter,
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

  // In your handlePropertyClick function:
  const fetchAllImagesForProperty = async (listingKey) => {
    try {
      if (mediaDataCache.current[listingKey]) {
        return processMediaData(mediaDataCache.current[listingKey], false); // false for full quality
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

      return processMediaData(data.value, false); // false for full quality
    } catch (error) {
      console.error("Error fetching property images:", error);
      return [];
    }
  };

  const processMediaData = (mediaItems, useMediumForThumbnails = false) => {
    // First filter to only include active images
    const activeMedia = mediaItems.filter(
      (item) =>
        item.MediaStatus !== "Deleted" &&
        item.MediaCategory === "Photo" &&
        item.MediaURL
    );

    // Group by base MediaKey
    const grouped = activeMedia.reduce((acc, current) => {
      const baseKey = current.MediaKey.split("-")[0];
      if (!acc[baseKey]) {
        acc[baseKey] = [];
      }
      acc[baseKey].push(current);
      return acc;
    }, {});

    // For each group, select the appropriate version
    return Object.values(grouped).map((group) => {
      if (useMediumForThumbnails) {
        // For thumbnails (property cards), prefer medium size
        return (
          group.find((item) => item.ImageSizeDescription === "Medium") ||
          group.find((item) => item.MediaKey.includes("-m")) ||
          group[0]
        );
      } else {
        // For full view, prefer largest/highest quality
        return (
          group.find(
            (item) =>
              !item.MediaKey.includes("-t") &&
              !item.MediaKey.includes("-m") &&
              !item.MediaKey.includes("-l") &&
              !item.MediaKey.includes("-nw")
          ) ||
          group.find((item) => item.ImageSizeDescription === "Largest") ||
          group.find((item) => item.ImageSizeDescription === "Large") ||
          group[0]
        );
      }
    });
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

  // const handleImageLoad = (listingKey) => {
  //   setImageLoadingStates((prev) => ({
  //     ...prev,
  //     [listingKey]: false,
  //   }));
  // };

  const handleImageError = (listingKey) => {
    setImageLoadingStates((prev) => ({
      ...prev,
      [listingKey]: false,
    }));
    // Optionally set a placeholder image in mediaData
  };

  // Replace the debounced version with a direct call:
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

  const handlePriceChange = (e, type) => {
    const value =
      e.target.value === ""
        ? ""
        : parseInt(e.target.value.replace(/,/g, "")) || 0;
    setPriceRange((prev) => ({
      ...prev,
      [type]: value,
    }));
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
      let filterParts = [];

      if (sanitizedLocation) {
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
      filterParts.push(`MlsStatus eq 'New'`);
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

  // for bed filter

  const handleBedFilterChange = (e) => {
    console.log("Bed filter changed to:", e.target.value);
    setBedFilter(e.target.value);
  };

  const handleBathFilterChange = (e) => {
    console.log("Bath filter changed to:", e.target.value);
    setBathFilter(e.target.value);
  };

  const geocodeAddress = async (address) => {
    try {
      const response = await fetch(
        `${GEOCODE_API}${encodeURIComponent(
          address
        )}&key=${GOOGLE_MAPS_API_KEY}`
      );
      const data = await response.json();

      if (data.status === "OK" && data.results.length > 0) {
        const location = data.results[0].geometry.location;
        return { lat: location.lat, lng: location.lng };
      }
      return null;
    } catch (error) {
      console.error("Geocoding error:", error);
      return null;
    }
  };

  const savePropertyToDatabase = async (property) => {
    try {
      // Normalize the address
      const normalizedAddress = property.UnparsedAddress
        ? property.UnparsedAddress.replace(/[#,]/g, "")
            .replace(/\s+/g, " ")
            .trim()
        : "";

      if (!normalizedAddress) {
        throw new Error("No address provided");
      }

      // Check if property already exists
      let exists = [];
      try {
        const existsResponse = await fetch(
          `https://ca-web-backend.onrender.com/properties?address=${encodeURIComponent(
            normalizedAddress
          )}`
        );
        exists = await existsResponse.json();
      } catch (err) {
        console.error("Error checking existing properties:", err);
      }

      if (exists && exists.length > 0) {
        return exists[0];
      }

      // If no coordinates, geocode the address
      if (!property.lat || !property.lng) {
        const coordinates = await geocodeAddress(normalizedAddress);
        if (!coordinates) {
          throw new Error("Could not geocode address");
        }
        property.lat = coordinates.lat;
        property.lng = coordinates.lng;
      }

      // Prepare property data
      const propertyData = {
        UnparsedAddress: normalizedAddress,
        ListPrice: property.ListPrice || 0,
        BedroomsTotal: property.BedroomsTotal || property.Bedrooms || 0,
        BathroomsTotalInteger:
          property.BathroomsTotalInteger || property.Bathrooms || 0,
        PropertySubType: property.PropertySubType || "",
        lat: property.lat,
        lng: property.lng,
        ParkingSpaces: property.ParkingSpaces || 0,
        // Add more fields as needed
      };

      // Save to database
      const response = await fetch(
        "https://ca-web-backend.onrender.com/save-properties",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify([propertyData]),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to save property");
      }

      const savedProperty = await response.json();
      console.log("Successfully saved property:", savedProperty);
      return savedProperty;
    } catch (error) {
      console.error("Error saving property:", error);
      throw error;
    }
  };

  const handleSearchResult = async (property) => {
    if (!property) return;

    try {
      // If property doesn't have coordinates, try to geocode it
      if (!property.lat || !property.lng) {
        if (!property.UnparsedAddress) {
          throw new Error("Property missing both coordinates and address");
        }

        const coordinates = await geocodeAddress(property.UnparsedAddress);
        if (!coordinates) {
          throw new Error("Geocoding failed");
        }

        // Update property with coordinates
        property.lat = coordinates.lat;
        property.lng = coordinates.lng;

        // Save to database
        await savePropertyToDatabase(property);
      }

      // Update UI with the property
      if (mapRef.current) {
        const position = { lat: property.lat, lng: property.lng };
        mapRef.current.panTo(position);
        mapRef.current.setZoom(15);
        setSelectedProperty({
          position,
          data: property,
        });
      }

      setShowSuggestions(false);
      if (property.UnparsedAddress) {
        setSearchQuery(property.UnparsedAddress);
      }
    } catch (error) {
      console.error("Error handling search result:", error);
      alert("Could not determine location for this property");
    }
  };

  const searchProperties = async (query) => {
    if (!query.trim()) {
      setSuggestedResults([]);
      return;
    }

    try {
      setLoading(true);

      // First try our database
      const formattedQuery = query.trim().replace(/'/g, "''");
      let results = [];

      try {
        const dbRes = await fetch(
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
            },
          }
        );

        if (dbRes.ok) {
          const dbData = await dbRes.json();
          results = dbData.value || dbData;
        }
      } catch (dbError) {
        console.error("Database search error:", dbError);
      }

      // Then try the proxy API
      try {
        const proxyRes = await fetch(
          `https://backend-theta-rust-73.vercel.app/api/proxy/Property?query=${encodeURIComponent(
            query
          )}`
        );

        if (proxyRes.ok) {
          const proxyData = await proxyRes.json();
          const newProperties = Array.isArray(proxyData)
            ? proxyData.filter(
                (proxyProp) =>
                  !results.some(
                    (dbProp) =>
                      dbProp.UnparsedAddress?.toLowerCase() ===
                      proxyProp.UnparsedAddress?.toLowerCase()
                  )
              )
            : [];

          // Save new properties to our database
          for (const property of newProperties) {
            try {
              if (!property.UnparsedAddress) continue;

              const storedProperty = await savePropertyToDatabase({
                UnparsedAddress: property.UnparsedAddress,
                ListPrice: property.ListPrice || 0,
                BedroomsTotal: property.BedroomsTotal || property.Bedrooms || 0,
                BathroomsTotalInteger:
                  property.BathroomsTotalInteger || property.Bathrooms || 0,
                PropertySubType: property.PropertySubType || "",
                lat: property.lat,
                lng: property.lng,
                ParkingSpaces: property.ParkingSpaces || 0,
              });

              results.push(storedProperty);
            } catch (err) {
              console.error("Failed to store property:", err);
              results.push(property);
            }
          }
        }
      } catch (proxyError) {
        console.error("Proxy search error:", proxyError);
      }

      const formattedResults = results.map((property) => ({
        id: property._id || property.ListingKey,
        address: property.UnparsedAddress,
        price: property.ListPrice,
        lat: property.lat,
        lng: property.lng,
        bedrooms: property.BedroomsTotal || property.Bedrooms,
        bathrooms: property.BathroomsTotalInteger || property.Bathrooms,
        type: property.PropertySubType,
      }));

      setSuggestedResults(formattedResults);
      setShowSuggestions(true);
    } catch (err) {
      console.error("Search error:", err);
      const lowerQuery = query.toLowerCase();
      const results = allProperties.filter((p) =>
        p.UnparsedAddress?.toLowerCase().includes(lowerQuery)
      );
      setSuggestedResults(results);
      setShowSuggestions(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (location = searchQuery) => {
    if (!location.trim()) return;

    try {
      setLoading(true);

      // First try to find exact match in suggestions
      const exactMatch = suggestedResults.find(
        (r) => r.address?.toLowerCase() === location.toLowerCase()
      );

      if (exactMatch) {
        await handleSearchResult(exactMatch);
        return;
      }

      // Then try to find in allProperties if we have it
      const localMatch = allProperties.find(
        (p) => p.UnparsedAddress?.toLowerCase() === location.toLowerCase()
      );

      if (localMatch) {
        await handleSearchResult(localMatch);
        return;
      }

      // If not found locally, geocode the address and create a new property
      const coordinates = await geocodeAddress(location);
      if (!coordinates) {
        throw new Error("Could not determine location for this address");
      }

      // Create a new property with the geocoded coordinates
      const newProperty = {
        UnparsedAddress: location,
        ListPrice: 0,
        ParkingSpaces: 0,
        BedroomsTotal: 0,
        BathroomsTotalInteger: 0,
        PropertySubType: "Unknown",
        lat: coordinates.lat,
        lng: coordinates.lng,
      };

      // Save to our database
      const storedProperty = await savePropertyToDatabase(newProperty);

      // Update local state
      setAllProperties((prev) => [...prev, storedProperty]);
      setFilteredProperties((prev) => [...prev, storedProperty]);

      await handleSearchResult(storedProperty);
      setSuggestedResults([
        {
          id: storedProperty._id,
          address: storedProperty.UnparsedAddress,
          price: storedProperty.ListPrice,
          lat: storedProperty.lat,
          lng: storedProperty.lng,
          bedrooms: storedProperty.BedroomsTotal,
          bathrooms: storedProperty.BathroomsTotalInteger,
          type: storedProperty.PropertySubType,
        },
      ]);
    } catch (err) {
      console.error("Search failed:", err);
      alert("Search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Add these refs for slider functionality
  const sliderRefs = useRef({});
  const sliderContainerRef = useRef(null);

  // Handle touch events for mobile swipe
  const handleTouchStart = (e, listingKey) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e, listingKey) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = (listingKey) => {
    if (touchStart - touchEnd > 50) {
      // Swipe left - next image
      nextImage(listingKey);
    }

    if (touchStart - touchEnd < -50) {
      // Swipe right - previous image
      prevImage(listingKey);
    }
  };

  // Navigation functions
  const nextImage = (listingKey) => {
    setProperties((prev) =>
      prev.map((property) => {
        if (property.ListingKey === listingKey) {
          const mediaCount = mediaData[property.ListingKey]?.length || 0;
          return {
            ...property,
            currentImageIndex: (property.currentImageIndex + 1) % mediaCount,
          };
        }
        return property;
      })
    );
  };

  const prevImage = (listingKey) => {
    setProperties((prev) =>
      prev.map((property) => {
        if (property.ListingKey === listingKey) {
          const mediaCount = mediaData[property.ListingKey]?.length || 0;
          return {
            ...property,
            currentImageIndex:
              (property.currentImageIndex - 1 + mediaCount) % mediaCount,
          };
        }
        return property;
      })
    );
  };

  // Update your property card rendering to include navigation controls
  const renderPropertyCard = (property) => {
    const mediaItems = mediaData[property.ListingKey] || [];
    const currentIndex = property.currentImageIndex || 0;
  };

  return (
    <div className="p-6">
      {/* Filter Section */}
      <div className="md:flex hidden bg-white p-4 -mt-10 rounded-lg shadow-md mb-2">
        <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Property Type
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-md"
              value={propertyTypeFilter}
              onChange={(e) => setPropertyTypeFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="Detached">Detached</option>
              {/* <option value="Semi Detached">Semi Detached</option> */}
              <option value="Condo">Condo</option>
              <option value="Multiplex">Multiplex</option>
              <option value="Townhouse">Townhouse</option>
              <option value="Commercial">Commercial</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Age (years)
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-md"
              value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value)}
            >
              {/* <option value="new">New Construction</option> */}
              <option value="All">All</option>

              <option value="0-5">0-5 years</option>
              <option value="6-10">6-10 years</option>
              <option value="new">0-20 years</option>
              <option value="21-30">21-30 years</option>
              <option value="31-50">31-50 years</option>
              <option value="51-99">51-99 years</option>
              <option value="100+">100+ years</option>
              <option value="unknown">Unknown age</option>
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
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Sold">Sold</option>
              <option value="All">All</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Transaction Type
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-md"
              value={transactionTypeFilter}
              onChange={(e) => setTransactionTypeFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="For Sale">For Sale</option>
              <option value="For Lease">For Lease</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Beds
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-md"
              value={bedFilter}
              onChange={handleBedFilterChange}
            >
              <option value="">Any</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
              <option value="5">5+</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Bath
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-md"
              value={bathFilter}
              onChange={handleBathFilterChange}
            >
              <option value="">Any</option>
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
              <option value="5">5+</option>
            </select>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Price Range
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Min"
                className="w-full p-2 border border-gray-300 rounded-md"
                value={
                  priceRange.min !== "" ? priceRange.min.toLocaleString() : ""
                }
                onChange={(e) => handlePriceChange(e, "min")}
              />
              <input
                type="text"
                placeholder="Max"
                className="w-full p-2 border border-gray-300 rounded-md"
                value={
                  priceRange.max !== "" ? priceRange.max.toLocaleString() : ""
                }
                onChange={(e) => handlePriceChange(e, "max")}
              />
            </div>
          </div>

          {/* <div className="flex items-end">
            <button
              className="w-full bg-orange-500 text-white p-2 rounded-md hover:bg-orange-600 transition-colors"
              onClick={() => debouncedFetchProperties(1)}
            >
              Apply Filters
            </button>
          </div> */}
        </div>
      </div>

      {/* Mobile Filter Button */}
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
                  <option value="">All</option>

                  <option value="Detached">Detached</option>
                  <option value="Condo">Condo</option>
                  <option value="Multiplex">Multiplex</option>
                  <option value="Townhouse">Townhouse</option>
                  <option value="Commercial">Commercial</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Age (years)
                </label>
                <select
                  className="w-full p-2 border border-gray-300 rounded-md"
                  value={ageFilter}
                  onChange={(e) => setAgeFilter(e.target.value)}
                >
                  <option value="All">All</option>
                  <option value="0-5">0-5 years</option>
                  <option value="6-10">6-10 years</option>
                  <option value="new">0-20 years</option>
                  <option value="21-30">21-30 years</option>
                  <option value="31-50">31-50 years</option>
                  <option value="51-99">51-99 years</option>
                  <option value="100+">100+ years</option>
                  <option value="unknown">Unknown age</option>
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
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Sold">Sold</option>
                  <option value="All">All</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Transaction Type
                </label>
                <select
                  className="w-full p-2 border border-gray-300 rounded-md"
                  value={transactionTypeFilter}
                  onChange={(e) => setTransactionTypeFilter(e.target.value)}
                >
                  <option value="All">All</option>
                  <option value="For Sale">For Sale</option>
                  <option value="For Lease">For Lease</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Beds
                </label>
                <select
                  className="w-full p-2 border border-gray-300 rounded-md"
                  value={bedFilter}
                  onChange={handleBedFilterChange}
                >
                  <option value="">Any</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                  <option value="4">4</option>
                  <option value="5">5+</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bath
                </label>
                <select
                  className="w-full p-2 border border-gray-300 rounded-md"
                  value={bathFilter}
                  onChange={handleBathFilterChange}
                >
                  <option value="">Any</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                  <option value="4">4</option>
                  <option value="5">5+</option>
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Price Range
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Min"
                    className="w-full p-2 border border-gray-300 rounded-md"
                    value={
                      priceRange.min !== ""
                        ? priceRange.min.toLocaleString()
                        : ""
                    }
                    onChange={(e) => handlePriceChange(e, "min")}
                  />
                  <input
                    type="text"
                    placeholder="Max"
                    className="w-full p-2 border border-gray-300 rounded-md"
                    value={
                      priceRange.max !== ""
                        ? priceRange.max.toLocaleString()
                        : ""
                    }
                    onChange={(e) => handlePriceChange(e, "max")}
                  />
                </div>
              </div>
            </div>

            <div className="mt-auto pt-4 border-t">
              <button
                className="w-full bg-orange-500 text-white p-3 rounded-md hover:bg-orange-600 transition-colors"
                onClick={() => {
                  debouncedFetchProperties(1);
                  setShowFilters(false);
                }}
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      </div>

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

      {totalHomesForSale > 0 && (
        <p className="text-lg font-bold text-gray-600 sm:mb-2 mb-4 sm:mt-0 mt-0">
          {totalHomesForSale.toLocaleString()}{" "}
          {totalHomesForSale === 1 ? "Home" : "Homes"} for Sales in
          <span className="text-red-600"> {searchLocation}</span>
          {searchLocationCity ? ` in ${searchLocationCity}` : ""}
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-2 mt-0 sm:mt-0">
        {properties.map((property) => {
          const mediaItems = mediaData[property.ListingKey] || [];
          // Use medium-sized images for thumbnails
          const processedMedia = processMediaData(mediaItems, true);
          const currentIndex = property.currentImageIndex || 0;

          return (
            <div
              key={property.ListingKey}
              className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden cursor-pointer border border-gray-200"
              onClick={() => handlePropertyClick(property)}
            >
              {/* Property Image */}
              <div
                className="w-full h-44 sm:h-52 md:h-56 relative overflow-hidden"
                onTouchStart={(e) => handleTouchStart(e, property.ListingKey)}
                onTouchMove={(e) => handleTouchMove(e, property.ListingKey)}
                onTouchEnd={() => handleTouchEnd(property.ListingKey)}
              >
                {imageLoadingStates[property.ListingKey] && (
                  <div className="absolute inset-0 bg-gray-200 animate-pulse"></div>
                )}

                {processedMedia.length > 0 ? (
                  <div className="relative h-full w-full">
                    {/* Slider container */}
                    <div
                      className="flex h-full transition-transform duration-300 ease-in-out"
                      style={{
                        transform: `translateX(-${currentIndex * 100}%)`,
                      }}
                    >
                      {processedMedia.map((media, index) => (
                        <div
                          key={media.MediaKey}
                          className="w-full h-full flex-shrink-0"
                        >
                          <img
                            src={media.MediaURL}
                            alt={`Property image ${index + 1}`}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            onLoad={() => handleImageLoad(property.ListingKey)}
                            onError={() =>
                              handleImageError(property.ListingKey)
                            }
                          />
                        </div>
                      ))}
                    </div>

                    {/* Navigation arrows */}
                    {processedMedia.length > 1 && (
                      <>
                        <button
                          className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-30 text-white p-0.5 rounded-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            prevImage(property.ListingKey);
                          }}
                        >
                          <FaChevronLeft size={10} />
                        </button>
                        <button
                          className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-30 text-white p-0.5 rounded-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            nextImage(property.ListingKey);
                          }}
                        >
                          <FaChevronRight size={10} />
                        </button>
                      </>
                    )}
                  </div>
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
                </p>

                <p className="text-xs sm:text-sm text-gray-500">
                  {property.UnparsedAddress}
                </p>
              </div>
            </div>
          );
        })}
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

export default ShowListingAfterSearch;
