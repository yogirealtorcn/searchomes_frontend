import { propertyPath } from "../../utils/propertyUrl";
import { listingBathrooms, listingBedrooms } from "../../utils/listingCounts";
import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  MapPin,
  Search,
  Filter,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  GoogleMap,
  Marker,
  InfoWindow,
  useJsApiLoader,
  Polygon,
} from "@react-google-maps/api";
import { motion, AnimatePresence } from "framer-motion";
import Supercluster from "supercluster";
import { Link, useLocation } from "react-router-dom";
import { API_BASE_URL } from "../../config";
import { useAuth } from "../../context/AuthContext";
import { trackPropertyClick, trackSearch } from "../../utils/trackEvent";

const containerStyle = {
  width: "100%",
  height: "100%",
};

const MAP_LIBRARIES = ["places", "geometry"];

let mapAuthFailed = false;
const mapFailureListeners = new Set();
if (typeof window !== "undefined") {
  const previousAuthFailure = window.gm_authFailure;
  window.gm_authFailure = () => {
    mapAuthFailed = true;
    mapFailureListeners.forEach((listener) => listener());
    if (typeof previousAuthFailure === "function") previousAuthFailure();
  };
}

const DEFAULT_CENTER = { lat: 43.6532, lng: -79.3832 };

const MapFromDatabase = () => {
  const { hasAccess } = useAuth();
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: "AIzaSyDlKnAJi9hC3r16lY5FXqm7_zHOQ760yHk",
    libraries: MAP_LIBRARIES,
  });
  const [mapFailed, setMapFailed] = useState(mapAuthFailed);
  const mapShellRef = useRef(null);
  const filterButtonRef = useRef(null);

  useEffect(() => {
    const fail = () => setMapFailed(true);
    mapFailureListeners.add(fail);
    return () => mapFailureListeners.delete(fail);
  }, []);

  useEffect(() => {
    const shell = mapShellRef.current;
    if (!shell || !isLoaded || mapFailed) return undefined;
    const check = () => {
      if (shell.querySelector(".gm-err-container, .gm-err-message")) setMapFailed(true);
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(shell, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [isLoaded, mapFailed]);

  const [allProperties, setAllProperties] = useState([]);
  const [filteredProperties, setFilteredProperties] = useState([]);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    propertyType: null,
    bedrooms: null,
    bathrooms: null,
    parking: null,
    listingType: "sale",
    priceRange: [0, 10000000],
  });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestedResults, setSuggestedResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [clusters, setClusters] = useState([]);
  const [bounds, setBounds] = useState(null);
  const [zoom, setZoom] = useState(24);
  const [isMapLoading, setIsMapLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [localRange, setLocalRange] = useState(filters.priceRange);
  const [localPriceRange, setLocalPriceRange] = useState(filters.priceRange);
  const [mapReady, setMapReady] = useState(false);
  const [mediaData, setMediaData] = useState({});
  const [imageLoadingStates, setImageLoadingStates] = useState({});
  const mediaDataCache = useRef({});

  const mapRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchContainerRef = useRef(null);
  const superclusterRef = useRef(null);
  const searchButtonRef = useRef(null);
  const location = useLocation();

  // Initialize supercluster
  useEffect(() => {
    superclusterRef.current = new Supercluster({
      radius: 60,
      maxZoom: 16,
    });
  }, []);

  const getColorForRegion = (name) => {
    return "#FF0000"; // All regions will now have red borders
  };

  const fetchMediaForProperty = async (listingKey) => {
    console.log("[Media Fetch] Starting for listingKey:", listingKey);
    if (!listingKey) return;

    // Check cache first
    if (mediaDataCache.current[listingKey]) {
      console.log("[Media Fetch] Using cached data for:", listingKey);
      setMediaData((prev) => ({
        ...prev,
        [listingKey]: mediaDataCache.current[listingKey],
      }));
      return;
    }

    try {
      const encodedFilter = encodeURIComponent(
        `ResourceRecordKey eq '${listingKey}'`
      );
      const url = `${API_BASE_URL}/api/proxy/Media?$filter=${encodedFilter}`;

      console.log("[Media Fetch] Full URL:", url);

      const response = await fetch(url);
      console.log("[Media Fetch] Response status:", response.status);

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const mediaData = await response.json();
      console.log("[Media Fetch] API response data:", mediaData);

      // Process and cache the data
      const processedMedia = processMediaData(mediaData);

      // Only cache if we got valid media
      if (processedMedia.length > 0) {
        mediaDataCache.current[listingKey] = processedMedia;
      }

      setMediaData((prev) => ({
        ...prev,
        [listingKey]: processedMedia,
      }));
    } catch (error) {
      console.error("[Media Fetch] Error:", error);
      // Store empty array in cache to prevent repeated failed requests
      mediaDataCache.current[listingKey] = [];
      setMediaData((prev) => ({
        ...prev,
        [listingKey]: [],
      }));
    }
  };

  const processMediaData = (mediaItems) => {
    console.log("[Media Processing] Raw input:", mediaItems);

    if (!mediaItems) return [];

    // Handle both response formats
    const items = Array.isArray(mediaItems.value)
      ? mediaItems.value
      : Array.isArray(mediaItems)
      ? mediaItems
      : [];

    console.log("[Media Processing] Extracted items:", items);

    // Filter and prioritize images - prefer larger images without watermarks
    return items
      .filter(
        (item) =>
          item &&
          (item.MediaCategory === "Photo" || item.MediaCategory === "Image")
      )
      .sort((a, b) => {
        // Sort by size - prefer larger images
        const sizeOrder = {
          LargestNoWatermark: 1,
          Largest: 2,
          Large: 3,
          Medium: 4,
          Thumbnail: 5,
        };
        return (
          (sizeOrder[a.ImageSizeDescription] || 99) -
          (sizeOrder[b.ImageSizeDescription] || 99)
        );
      })
      .map((item) => ({
        url: item.MediaURL || item.mediaURL || item.url,
        description:
          item.ShortDescription || item.description || "Property Image",
        size: item.ImageSizeDescription || "Unknown",
      }));
  };

  // Call this when a property is selected
  useEffect(() => {
    if (selectedProperty && selectedProperty.data) {
      const listingKey =
        selectedProperty.data.ListingKey || selectedProperty.data._id;
      console.log("Fetching media for:", listingKey); // Debug log
      if (listingKey) {
        fetchMediaForProperty(listingKey);
      }
    }
  }, [selectedProperty]);

  // Update clusters when filtered properties or map bounds/zoom change
  useEffect(() => {
    if (!filteredProperties.length || !bounds) return;

    const points = filteredProperties.map((property) => ({
      type: "Feature",
      properties: {
        cluster: false,
        propertyId: property._id,
        ...property,
      },
      geometry: {
        type: "Point",
        coordinates: [property.lng, property.lat],
      },
    }));

    superclusterRef.current.load(points);
    const newClusters = superclusterRef.current.getClusters(
      [bounds.west, bounds.south, bounds.east, bounds.north],
      zoom
    );
    setClusters(newClusters);
  }, [filteredProperties, bounds, zoom]);

  // Apply filters to properties
  const applyFilters = (properties) => {
    return properties.filter((property) => {
      // Property Type filter
      if (
        filters.propertyType &&
        !property.PropertySubType?.toLowerCase().includes(
          filters.propertyType.toLowerCase()
        )
      ) {
        return false;
      }

      // Hide commercial properties unless explicitly filtered
      if (
        !filters.propertyType &&
        property.PropertySubType?.toLowerCase().includes("commercial")
      ) {
        return false;
      }

      // Listing Type filter (sale/lease)
      if (filters.listingType) {
        if (filters.listingType === "sale") {
          if (!property.ListPrice || property.ListPrice <= 100000) return false;
        } else if (filters.listingType === "lease") {
          if (!property.ListPrice || property.ListPrice > 100000) return false;
        }
      }

      // Bedrooms filter
      if (filters.bedrooms) {
        const bedrooms = property.BedroomsTotal || 0;
        if (filters.bedrooms < 5) {
          if (bedrooms !== filters.bedrooms) return false;
        } else {
          if (bedrooms < 5) return false;
        }
      }

      // Bathroom filter
      if (filters.bathrooms) {
        const bathrooms = property.BathroomsTotalInteger || 0;
        if (filters.bathrooms < 5) {
          if (bathrooms !== filters.bathrooms) return false;
        } else {
          if (bathrooms < 5) return false;
        }
      }

      // Parking filter
      if (filters.parking) {
        const parking = property.ParkingSpaces || 0;
        if (filters.parking < 5) {
          if (parking !== filters.parking) return false;
        } else {
          if (parking < 5) return false;
        }
      }

      // Price range only when user has full access
      if (hasAccess && property.ListPrice != null) {
        const [minP, maxP] = filters.priceRange || [0, 10000000];
        if (property.ListPrice < minP || property.ListPrice > maxP) {
          return false;
        }
      }

      return true;
    });
  };

  // Fetch properties within current map bounds
  const fetchPropertiesWithinBounds = async (mapBounds) => {
    if (!mapBounds) {
      console.error("Map bounds are not available");
      return;
    }

    try {
      const ne = mapBounds.getNorthEast();
      const sw = mapBounds.getSouthWest();

      if (!ne || !sw) {
        console.error("Could not get map bounds coordinates");
        return;
      }

      const queryParams = new URLSearchParams({
        nelat: ne.lat(),
        nelng: ne.lng(),
        swlat: sw.lat(),
        swlng: sw.lng(),
      });

      const res = await fetch(
        `https://ca-web-backend.onrender.com/properties-within-bounds?${queryParams}`
      );

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const data = await res.json();
      setAllProperties(data);
      setFilteredProperties(applyFilters(data));
    } catch (err) {
      console.error("Failed to fetch properties:", err);
    }
  };

  // Update filtered properties when filters change
  useEffect(() => {
    setFilteredProperties(applyFilters(allProperties));
  }, [filters, allProperties]);

  const searchProperties = async (query) => {
    if (!query.trim()) {
      setSuggestedResults([]);
      return;
    }

    try {
      setLoading(true);

      // First check localStorage for cached results
      // In your searchProperties function:
      const cachedResults = localStorage.getItem(`search:${query}`);
      if (cachedResults) {
        const parsedResults = JSON.parse(cachedResults);
        setSuggestedResults(parsedResults);

        // Also return the parsed results for immediate use
        return parsedResults;
      }

      // Then try our API
      const formattedQuery = query.trim().replace(/'/g, "''");
      const apiRes = await fetch(
        `${API_BASE_URL}/api/proxy/Property?$top=5&$orderby=ModificationTimestamp desc&$filter=contains(City, '${formattedQuery}')` +
          ` or contains(CityRegion, '${formattedQuery}')` +
          ` or contains(CrossStreet, '${formattedQuery}')` +
          ` or contains(UnparsedAddress, '${formattedQuery}')` +
          ` or contains(PostalCode, '${formattedQuery.replace(/\s+/g, "")}')` +
          ` or contains(ListingKey, '${formattedQuery}')`
      );

      let results = [];

      if (apiRes.ok) {
        const apiData = await apiRes.json();
        results = apiData.value || apiData;

        // Format and store in localStorage
        const formattedResults = results.map((property) => ({
          id: property.ListingKey || property._id,
          address: property.UnparsedAddress,
          price: property.ListPrice,
          lat: property.lat,
          lng: property.lng,
          bedrooms: property.BedroomsTotal,
          bathrooms: property.BathroomsTotalInteger,
          type: property.PropertySubType,
        }));

        // Store in localStorage for future use
        localStorage.setItem(
          `search:${query}`,
          JSON.stringify(formattedResults)
        );
        setSuggestedResults(formattedResults);
      }
    } catch (err) {
      console.error("Search error:", err);
      // Fallback to local search if API fails
      const lowerQuery = query.toLowerCase();
      const localResults = allProperties.filter((p) =>
        p.UnparsedAddress?.toLowerCase().includes(lowerQuery)
      );
      setSuggestedResults(localResults);
    } finally {
      setLoading(false);
    }
  };

  // Modify the onLoad function to check for location param after map loads
  const onLoad = useCallback(
    (map) => {
      mapRef.current = map;
      setMapReady(true);

      // Add a small delay to ensure the map is fully initialized
      setTimeout(() => {
        try {
          const initialBounds = map.getBounds();
          if (!initialBounds) {
            console.warn("Map bounds not available on initial load");
            return;
          }

          fetchPropertiesWithinBounds(initialBounds);

          const ne = initialBounds.getNorthEast();
          const sw = initialBounds.getSouthWest();

          if (ne && sw) {
            setBounds({
              north: ne.lat(),
              east: ne.lng(),
              south: sw.lat(),
              west: sw.lng(),
            });
          }

          const initialZoom = map.getZoom(20);
          if (initialZoom) {
            setZoom(initialZoom);
          }

          // Check for location param after map is ready
          const searchParams = new URLSearchParams(location.search);
          const locationParam = searchParams.get("location");
          if (locationParam) {
            const decodedLocation = decodeURIComponent(locationParam);
            handleAutoSearch(decodedLocation);
          }
        } catch (error) {
          console.error("Error in onLoad callback:", error);
        }
      }, 100);
    },
    [location.search]
  );

  const onIdle = useCallback(() => {
    if (!mapRef.current) {
      console.warn("Map reference not available");
      return;
    }

    try {
      setIsMapLoading(true);
      setLoadingProgress(0);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setLoadingProgress((prev) => {
          if (prev >= 100) {
            clearInterval(progressInterval);
            return 100;
          }
          return prev + 10;
        });
      }, 200);

      const newBounds = mapRef.current.getBounds();
      if (!newBounds) {
        console.warn("Could not get current map bounds");
        setIsMapLoading(false);
        return;
      }

      fetchPropertiesWithinBounds(newBounds).finally(() => {
        clearInterval(progressInterval);
        setLoadingProgress(100);
        setTimeout(() => setIsMapLoading(false), 300);
      });

      const ne = newBounds.getNorthEast();
      const sw = newBounds.getSouthWest();

      if (ne && sw) {
        setBounds({
          north: ne.lat(),
          east: ne.lng(),
          south: sw.lat(),
          west: sw.lng(),
        });
      }

      const newZoom = mapRef.current.getZoom();
      if (newZoom) {
        setZoom(newZoom);
      }
    } catch (error) {
      console.error("Error in onIdle callback:", error);
      setIsMapLoading(false);
    }
  }, []);

  const onMapClick = useCallback(() => {
    setSelectedProperty(null);
  }, []);

  const hasActiveFilters = () => {
    return Object.entries(filters).some(([key, val]) => {
      if (key === "priceRange") {
        return val[0] !== 0 || val[1] !== 10000000;
      }
      if (key === "listingType") {
        return val === "lease";
      }
      return val !== null;
    });
  };

  const clearFilters = () => {
    setFilters({
      propertyType: null,
      bedrooms: null,
      bathrooms: null,
      parking: null,
      listingType: "sale",
      priceRange: [0, 10000000],
    });
    setLocalRange([0, 10000000]);
  };

  const updateFilter = (filterName, value) => {
    setFilters((prev) => ({
      ...prev,
      [filterName]: prev[filterName] === value ? null : value,
    }));
  };

  const capitalizeInput = (str) => {
    if (!str) return "";
    return str
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };

  const handleSearchChange = (e) => {
    const originalValue = e.target.value;
    const capitalizedValue = capitalizeInput(originalValue);

    e.target.value = capitalizedValue;
    setSearchQuery(originalValue);

    if (originalValue.trim() === "") {
      setSuggestedResults([]);
      return;
    }

    const timer = setTimeout(() => {
      searchProperties(originalValue);
    }, 300);

    return () => clearTimeout(timer);
  };

  // Add this function to handle the auto search
  const handleAutoSearch = async (query) => {
    try {
      setLoading(true);
      setSearchQuery(query);

      // First check if we have a direct match in allProperties
      const directMatch = allProperties.find(
        (p) => p.UnparsedAddress?.toLowerCase() === query.toLowerCase()
      );

      if (directMatch) {
        await handleSearchResult(directMatch);
        return;
      }

      // Otherwise, perform the search
      await searchProperties(query);

      // Wait for the search results to populate
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Check suggestedResults after search
      if (suggestedResults.length > 0) {
        const firstResult = suggestedResults[0];
        await handleSearchResult({
          ...firstResult,
          ListingKey: firstResult.id,
          UnparsedAddress: firstResult.address,
          ListPrice: firstResult.price,
          BedroomsTotal: firstResult.bedrooms,
          BathroomsTotalInteger: firstResult.bathrooms,
          PropertySubType: firstResult.type,
        });
      } else {
        // If no results, try geocoding the address directly
        const coordinates = await geocodeAddress(query);
        if (coordinates) {
          const newProperty = {
            UnparsedAddress: query,
            lat: coordinates.lat,
            lng: coordinates.lng,
            // Add default values for other required fields
            ListPrice: 0,
            BedroomsTotal: 0,
            BathroomsTotalInteger: 0,
            PropertySubType: "Unknown",
          };

          const storedProperty = await storePropertyInDatabase(newProperty);
          await handleSearchResult(storedProperty);
        }
      }
    } catch (error) {
      console.error("Error handling auto search:", error);
    } finally {
      setLoading(false);
    }
  };

  // Handle the case where the map loads after the location param is set
  useEffect(() => {
    if (mapReady && searchQuery) {
      const searchParams = new URLSearchParams(location.search);
      const locationParam = searchParams.get("location");

      if (locationParam) {
        const decodedLocation = decodeURIComponent(locationParam);
        handleSearchAndSelectFirst(decodedLocation);
      }
    }
  }, [mapReady, searchQuery, location.search]);

  const handleSearchAndSelectFirst = async (query) => {
    try {
      setLoading(true);
      await searchProperties(query);

      if (suggestedResults.length > 0) {
        const firstResult = suggestedResults[0];
        await handleSearchResult({
          ...firstResult,
          ListingKey: firstResult.id,
          UnparsedAddress: firstResult.address,
          ListPrice: firstResult.price,
          BedroomsTotal: firstResult.bedrooms,
          BathroomsTotalInteger: firstResult.bathrooms,
          PropertySubType: firstResult.type,
        });
      }
    } catch (error) {
      console.error("Error handling search and select:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (location = searchQuery) => {
    if (!location.trim()) return;

    trackSearch(location.trim(), { source: "map" });

    try {
      setLoading(true);

      const exactMatch = suggestedResults.find(
        (r) => r.address?.toLowerCase() === location.toLowerCase()
      );

      if (exactMatch) {
        await handleSearchResult(exactMatch);
        return;
      }

      const localMatch = allProperties.find(
        (p) => p.UnparsedAddress?.toLowerCase() === location.toLowerCase()
      );

      if (localMatch) {
        await handleSearchResult(localMatch);
        return;
      }

      const coordinates = await geocodeAddress(location);
      if (!coordinates) {
        throw new Error("Could not determine location for this address");
      }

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

      const storedProperty = await storePropertyInDatabase(newProperty);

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

  const GEOCODE_API =
    "https://maps.googleapis.com/maps/api/geocode/json?address=";
  const GOOGLE_MAPS_API_KEY = "AIzaSyDlKnAJi9hC3r16lY5FXqm7_zHOQ760yHk";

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

  const handleSearchResult = async (property) => {
    if (!mapRef.current) return;

    try {
      setLoading(true);

      // Find existing property or use the passed one
      const existingProperty =
        allProperties.find(
          (p) =>
            p._id === property.id ||
            p.ListingKey === property.id ||
            p.UnparsedAddress === property.UnparsedAddress
        ) || property;

      let position;
      if (existingProperty.lat && existingProperty.lng) {
        position = { lat: existingProperty.lat, lng: existingProperty.lng };
      } else if (existingProperty.UnparsedAddress || existingProperty.address) {
        const addressToGeocode =
          existingProperty.UnparsedAddress || existingProperty.address;
        const coordinates = await geocodeAddress(addressToGeocode);
        if (!coordinates) throw new Error("Could not geocode address");
        position = coordinates;
      } else {
        throw new Error("No location data available");
      }

      mapRef.current.panTo(position);
      mapRef.current.setZoom(17);

      // Set the selected property with all necessary data
      if (hasAccess) {
        setSelectedProperty({
          position,
          data: {
            ...existingProperty,
            ListingKey: existingProperty.ListingKey || existingProperty.id,
            UnparsedAddress:
              existingProperty.UnparsedAddress || existingProperty.address,
          },
        });
      }

      setShowSuggestions(false);
      if (existingProperty.UnparsedAddress) {
        setSearchQuery(existingProperty.UnparsedAddress);
      }

      // Trigger media fetch immediately
      const listingKey = existingProperty.ListingKey || existingProperty.id;
      if (listingKey) {
        fetchMediaForProperty(listingKey);
      }
    } catch (error) {
      console.error("Location error:", error);
    } finally {
      setLoading(false);
    }
  };

  const storePropertyInDatabase = async (property) => {
    try {
      let cleanedAddress = property.UnparsedAddress
        ? property.UnparsedAddress.replace(/[#,]/g, "").trim()
        : `Property at ${property.lat.toFixed(6)}, ${property.lng.toFixed(6)}`;

      const firstCommaIndex = cleanedAddress.indexOf(",");
      const addressToStore =
        firstCommaIndex !== -1
          ? cleanedAddress.substring(0, firstCommaIndex).trim()
          : cleanedAddress;

      if (property._id || property.ListingKey) {
        localStorage.setItem(
          `propertyAddress:${property._id || property.ListingKey}`,
          addressToStore
        );
      }

      const propertyData = {
        UnparsedAddress: cleanedAddress,
        Bedrooms: property.BedroomsTotal || property.bedrooms || 0,
        Bathrooms: property.BathroomsTotalInteger || property.bathrooms || 0,
        ListPrice: property.ListPrice || property.price || 0,
        lat: property.lat,
        lng: property.lng,
        ParkingSpaces: property.ParkingSpaces || 0,
        BedroomsTotal: property.BedroomsTotal || property.bedrooms || 0,
        BathroomsTotalInteger:
          property.BathroomsTotalInteger || property.bathrooms || 0,
        PropertySubType: property.PropertySubType || property.type || "Unknown",
      };

      const res = await fetch(
        `https://ca-web-backend.onrender.com/save-properties`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify([propertyData]),
        }
      );

      if (!res.ok) {
        throw new Error("Failed to store property");
      }

      const responseData = await res.json();

      return {
        ...propertyData,
        _id: responseData.insertedIds?.[0] || Date.now().toString(),
      };
    } catch (error) {
      console.error("Error storing property:", error);
      return {
        ...property,
        UnparsedAddress:
          property.UnparsedAddress ||
          `Property at ${property.lat}, ${property.lng}`,
        _id: Date.now().toString(),
      };
    }
  };

  const handleClusterClick = (cluster) => {
    if (!mapRef.current) return;

    const [longitude, latitude] = cluster.geometry.coordinates;
    const expansionZoom = Math.min(
      superclusterRef.current.getClusterExpansionZoom(cluster.id),
      20
    );

    mapRef.current.panTo({ lat: latitude, lng: longitude });
    mapRef.current.setZoom(expansionZoom);
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(e.target)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const formatAddress = (address) => {
    if (!address) return "N/A";

    const parts = address.split(",");

    return parts
      .map((part) => {
        part = part.trim();

        return part
          .split(" ")
          .map((word) => {
            if (!word) return "";
            if (word === "ON" || word === "on") return "ON";
            if (/^[A-Za-z]\d[A-Za-z]\s?\d[A-Za-z]\d$/.test(word)) {
              return word.toUpperCase().replace(/(\w{3}) ?(\w{3})/, "$1 $2");
            }
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
          })
          .join(" ");
      })
      .join(", ");
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handlePriceRangeChange = (min, max) => {
    // Allow min to be empty (undefined/null) when user clears input
    const newMin = min === "" ? null : Number(min);
    const newMax = max === "" ? null : Number(max);

    // Ensure we have valid numbers or fall back to defaults
    const finalMin =
      newMin !== null && !isNaN(newMin) ? Math.max(0, newMin) : 0;
    const finalMax =
      newMax !== null && !isNaN(newMax) ? Math.min(10000000, newMax) : 10000000;

    setLocalPriceRange([finalMin, finalMax]);
    setFilters((prev) => ({
      ...prev,
      priceRange: [finalMin, finalMax],
    }));
  };

  const handleThumbMouseDown = (type) => (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startValue = type === "min" ? localPriceRange[0] : localPriceRange[1];

    const handleMouseMove = (moveEvent) => {
      const slider = e.currentTarget.parentElement;
      const rect = slider.getBoundingClientRect();
      const percent = (moveEvent.clientX - rect.left) / rect.width;
      let newValue = Math.round(percent * 10000000);

      if (type === "min") {
        newValue = Math.max(0, Math.min(newValue, localPriceRange[1]));
        handlePriceRangeChange(newValue, localPriceRange[1]);
      } else {
        newValue = Math.max(localPriceRange[0], Math.min(newValue, 10000000));
        handlePriceRangeChange(localPriceRange[0], newValue);
      }
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handleThumbTouchStart = (type) => (e) => {
    const touch = e.touches[0];
    const startX = touch.clientX;
    const startValue = type === "min" ? localPriceRange[0] : localPriceRange[1];

    const handleTouchMove = (moveEvent) => {
      const touch = moveEvent.touches[0];
      const slider = e.currentTarget.parentElement;
      const rect = slider.getBoundingClientRect();
      const percent = (touch.clientX - rect.left) / rect.width;
      let newValue = Math.round(percent * 10000000);

      if (type === "min") {
        newValue = Math.max(0, Math.min(newValue, localPriceRange[1]));
        handlePriceRangeChange(newValue, localPriceRange[1]);
      } else {
        newValue = Math.max(localPriceRange[0], Math.min(newValue, 10000000));
        handlePriceRangeChange(localPriceRange[0], newValue);
      }
    };

    const handleTouchEnd = () => {
      document.removeEventListener("touchmove", handleTouchMove);
      document.removeEventListener("touchend", handleTouchEnd);
    };

    document.addEventListener("touchmove", handleTouchMove);
    document.addEventListener("touchend", handleTouchEnd);
  };

  const handleTrackClick = (e) => {
    const slider = e.currentTarget;
    const rect = slider.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const newValue = Math.round(percent * 10000000);

    // Determine which thumb is closer
    const minDist = Math.abs(newValue - localPriceRange[0]);
    const maxDist = Math.abs(newValue - localPriceRange[1]);

    if (minDist < maxDist) {
      handlePriceRangeChange(
        Math.min(newValue, localPriceRange[1]),
        localPriceRange[1]
      );
    } else {
      handlePriceRangeChange(
        localPriceRange[0],
        Math.max(newValue, localPriceRange[0])
      );
    }
  };

  const handleTrackTouchStart = (e) => {
    const touch = e.touches[0];
    const slider = e.currentTarget;
    const rect = slider.getBoundingClientRect();
    const percent = (touch.clientX - rect.left) / rect.width;
    const newValue = Math.round(percent * 10000000);

    // Determine which thumb is closer
    const minDist = Math.abs(newValue - localPriceRange[0]);
    const maxDist = Math.abs(newValue - localPriceRange[1]);

    if (minDist < maxDist) {
      handlePriceRangeChange(
        Math.min(newValue, localPriceRange[1]),
        localPriceRange[1]
      );
    } else {
      handlePriceRangeChange(
        localPriceRange[0],
        Math.max(newValue, localPriceRange[0])
      );
    }
  };

  const regionBoundaries = {
    toronto: {
      name: "Toronto",
      paths: [
        { lng: -79.54101625999127, lat: 43.584915998236 },
        { lng: -79.54867481314574, lat: 43.59049153218808 },
        { lng: -79.5494803928682, lat: 43.592325268222595 },
        { lng: -79.54863645220615, lat: 43.59524246040198 },
        { lng: -79.55385353993563, lat: 43.59582588186876 },
        { lng: -79.56735131869536, lat: 43.60988595006211 },
        { lng: -79.56691654866773, lat: 43.62066860414106 },
        { lng: -79.56396773555156, lat: 43.62818402946394 },
        { lng: -79.5866825155557, lat: 43.62968884114326 },
        { lng: -79.58754670909389, lat: 43.64477691375427 },
        { lng: -79.59637735717354, lat: 43.646668105405666 },
        { lng: -79.59440439427271, lat: 43.65289699590767 },
        { lng: -79.59983244818197, lat: 43.64379066810133 },
        { lng: -79.61179805060459, lat: 43.64686907445869 },
        { lng: -79.6216374487616, lat: 43.654269271922146 },
        { lng: -79.61025451394794, lat: 43.64714730463572 },
        { lng: -79.58788757672046, lat: 43.66683060304061 },
        { lng: -79.5907808875688, lat: 43.669201523713554 },
        { lng: -79.62517101986924, lat: 43.72913856187179 },
        { lng: -79.63194698089139, lat: 43.75493513698163 },
        { lng: -79.5909642090824, lat: 43.76051480527656 },
        { lng: -79.5064947561221, lat: 43.778903688319105 },
        { lng: -79.28660550181694, lat: 43.828546430867476 },
        { lng: -79.17009820076487, lat: 43.855599181455716 },
        { lng: -79.15209294005211, lat: 43.81458674825981 },
        { lng: -79.13393202314353, lat: 43.80654748721008 },
        { lng: -79.13360603864334, lat: 43.80341451204512 },
        { lng: -79.13561735163604, lat: 43.80093701989452 },
        { lng: -79.13036663473204, lat: 43.80191810971928 },
        { lng: -79.12479630024626, lat: 43.80018760987079 },
        { lng: -79.12414674148664, lat: 43.79752246605884 },
        { lng: -79.12058360137571, lat: 43.79719514285395 },
        { lng: -79.12090701099245, lat: 43.795137348884225 },
        { lng: -79.11766806140903, lat: 43.794061864845304 },
        { lng: -79.1283042391448, lat: 43.781200841925056 },
        { lng: -79.15051032477204, lat: 43.761940897689016 },
        { lng: -79.15310005177322, lat: 43.759134690404835 },
        { lng: -79.15767470535769, lat: 43.75919774221808 },
        { lng: -79.16742833916749, lat: 43.756706100683175 },
        { lng: -79.1764228693841, lat: 43.7536117081535 },
        { lng: -79.1883578775747, lat: 43.74723405378279 },
        { lng: -79.20231363109042, lat: 43.735938119859156 },
        { lng: -79.20633635316344, lat: 43.734283263457854 },
        { lng: -79.21130778675213, lat: 43.72989335411998 },
        { lng: -79.22124166687136, lat: 43.720853646157764 },
        { lng: -79.22629869883953, lat: 43.71280700007745 },
        { lng: -79.23080554518586, lat: 43.71154913577794 },
        { lng: -79.23596027345401, lat: 43.70462722663862 },
        { lng: -79.24461514859806, lat: 43.700040640659324 },
        { lng: -79.25701367791874, lat: 43.69485359730402 },
        { lng: -79.2777398142354, lat: 43.67323443502079 },
        { lng: -79.2941746432734, lat: 43.667387152206544 },
        { lng: -79.298467152816, lat: 43.66587504817784 },
        { lng: -79.3031479393205, lat: 43.66481308829668 },
        { lng: -79.30663586428663, lat: 43.65903625013817 },
        { lng: -79.3125104758756, lat: 43.657110443283386 },
        { lng: -79.31452834845956, lat: 43.66275420758009 },
        { lng: -79.31783402874788, lat: 43.661625995888244 },
        { lng: -79.31416275115565, lat: 43.65790734223458 },
        { lng: -79.31636545731736, lat: 43.65750890556933 },
        { lng: -79.3157222474228, lat: 43.65166517909441 },
        { lng: -79.32361710223368, lat: 43.645554196796326 },
        { lng: -79.32930856587717, lat: 43.64874217359116 },
        { lng: -79.34819416741244, lat: 43.633703372971695 },
        { lng: -79.38967168123297, lat: 43.61239192672312 },
        { lng: -79.40367680717442, lat: 43.62783115283662 },
        { lng: -79.40064780253371, lat: 43.632761645886376 },
        { lng: -79.40156762181601, lat: 43.634935447599645 },
        { lng: -79.41543655143147, lat: 43.63105047359403 },
        { lng: -79.42563988399438, lat: 43.630671934906445 },
        { lng: -79.45337344474397, lat: 43.639099653837434 },
        { lng: -79.47069088730788, lat: 43.63257163262858 },
        { lng: -79.48128914725923, lat: 43.61883848422329 },
        { lng: -79.49241112751986, lat: 43.60178588283006 },
        { lng: -79.49594077034232, lat: 43.602544207145456 },
        { lng: -79.50235022735325, lat: 43.59515453395008 },
        { lng: -79.52019873203504, lat: 43.59106494881826 },
        { lng: -79.5351477863814, lat: 43.58868199331184 },
        { lng: -79.54052927536296, lat: 43.58521769175616 },
        { lng: -79.54103353389229, lat: 43.58489397087831 },
      ],
    },
    peel: {
      paths: [
        { lng: -79.54152045564784, lat: 43.58492103748185 },
        { lng: -79.55007678650942, lat: 43.591658534206545 },
        { lng: -79.54832724373667, lat: 43.59512422660083 },
        { lng: -79.55375299969015, lat: 43.59565691479861 },
        { lng: -79.55356802939296, lat: 43.598320842517694 },
        { lng: -79.55411834993157, lat: 43.599452721851605 },
        { lng: -79.55577231724779, lat: 43.60005181464496 },
        { lng: -79.55623222524017, lat: 43.60251506777206 },
        { lng: -79.55908117208608, lat: 43.60451182489291 },
        { lng: -79.56394425297884, lat: 43.60770279731844 },
        { lng: -79.56752391101631, lat: 43.61042862937401 },
        { lng: -79.5642770736621, lat: 43.6131428747515 },
        { lng: -79.56817516691589, lat: 43.61505478451491 },
        { lng: -79.56742048959504, lat: 43.6176041986875 },
        { lng: -79.56515736132626, lat: 43.624338584263626 },
        { lng: -79.56352362449152, lat: 43.62761334262703 },
        { lng: -79.56653988637937, lat: 43.6286146263179 },
        { lng: -79.56955648925421, lat: 43.6268863038691 },
        { lng: -79.57583921827002, lat: 43.625339022638286 },
        { lng: -79.5851317049689, lat: 43.62897506034494 },
        { lng: -79.586009273266, lat: 43.63161111080194 },
        { lng: -79.58599794670361, lat: 43.639874166565534 },
        { lng: -79.59215093553652, lat: 43.64505384227829 },
        { lng: -79.59717208322071, lat: 43.64251151890187 },
        { lng: -79.60106493795324, lat: 43.644237341157094 },
        { lng: -79.60658017789322, lat: 43.64514485423254 },
        { lng: -79.60871127285426, lat: 43.64677876923102 },
        { lng: -79.58763598520243, lat: 43.665917123229434 },
        { lng: -79.6199875253746, lat: 43.718398410329286 },
        { lng: -79.67867990327571, lat: 43.819218127085065 },
        { lng: -79.71798325626236, lat: 43.888421417091905 },
        { lng: -79.74684653115956, lat: 43.937789228472155 },
        { lng: -79.77471875741205, lat: 43.990062177896476 },
        { lng: -79.96994802113545, lat: 43.94698475554995 },
        { lng: -80.07073467838353, lat: 43.924771903376325 },
        { lng: -80.07687691695652, lat: 43.920121211877074 },
        { lng: -80.09376025625446, lat: 43.904443733947915 },
        { lng: -80.09725752237574, lat: 43.907623245864556 },
        { lng: -80.14402290809163, lat: 43.86515272681547 },
        { lng: -80.14420668862331, lat: 43.86476780724351 },
        { lng: -79.7886610364453, lat: 43.60056279098984 },
        { lng: -79.7984824194383, lat: 43.59784428038344 },
        { lng: -79.81041402200863, lat: 43.58822967137846 },
        { lng: -79.8081022539426, lat: 43.58466907058394 },
        { lng: -79.69728432761177, lat: 43.508378985945484 },
        { lng: -79.68161686727154, lat: 43.52276142015876 },
        { lng: -79.62485579930275, lat: 43.48179825578461 },
        { lng: -79.62382449100846, lat: 43.48250420079182 },
        { lng: -79.61997170304501, lat: 43.48558202431167 },
        { lng: -79.61588549719453, lat: 43.48805261865516 },
        { lng: -79.61536005651371, lat: 43.49019845718257 },
        { lng: -79.60643798274742, lat: 43.49655587710947 },
        { lng: -79.60241844336922, lat: 43.50671238963065 },
        { lng: -79.60173151286357, lat: 43.528684035889654 },
        { lng: -79.59550626008571, lat: 43.53880826418768 },
        { lng: -79.59138329321448, lat: 43.53947971753337 },
        { lng: -79.58414827664298, lat: 43.54454123030942 },
        { lng: -79.58179258829725, lat: 43.54716338334066 },
        { lng: -79.57674431145784, lat: 43.55502979361077 },
        { lng: -79.54617617142272, lat: 43.57254731999808 },
        { lng: -79.54071884755825, lat: 43.57228251469107 },
        { lng: -79.53951020601757, lat: 43.57359600133029 },
        { lng: -79.54277697680224, lat: 43.581211389250996 },
        { lng: -79.54155168309406, lat: 43.58492675389931 },
      ],
      name: "Peel",
    },
    york: {
      paths: [
        { lng: -79.63916827480719, lat: 43.749965665620664 },
        { lng: -79.64324498216259, lat: 43.75828242987461 },
        { lng: -79.67870180604082, lat: 43.8196854089023 },
        { lng: -79.77628616044684, lat: 43.989495386467496 },
        { lng: -79.63361722613902, lat: 44.02106147848838 },
        { lng: -79.55555629784986, lat: 44.08573014240332 },
        { lng: -79.5454475252367, lat: 44.136928702399814 },
        { lng: -79.51636665802643, lat: 44.16607169512295 },
        { lng: -79.5177515782788, lat: 44.20314829749452 },
        { lng: -79.46524755421909, lat: 44.44544584364124 },
        { lng: -79.24438148481936, lat: 44.45666210251554 },
        { lng: -79.25419757952433, lat: 44.44404897566821 },
        { lng: -79.2267125143507, lat: 44.42652622515652 },
        { lng: -79.15720031039545, lat: 44.263045867543894 },
        { lng: -79.3279703198041, lat: 44.22343568927769 },
        { lng: -79.2508749378173, lat: 43.8366913923677 },
        { lng: -79.63918488803753, lat: 43.7499852180774 },
      ],

      name: "York",
    },
    durham: {
      paths: [
        { lng: -79.63600951247165, lat: 43.750818520368654 },
        { lng: -79.63912089293817, lat: 43.75002995621142 },
        { lng: -79.66428626405637, lat: 43.794923488020174 },
        { lng: -79.77599814503715, lat: 43.990217023536275 },
        { lng: -79.63102513438469, lat: 44.0230789081661 },
        { lng: -79.62950502529294, lat: 44.02745275543367 },
        { lng: -79.62380316465593, lat: 44.026632424697624 },
        { lng: -79.61239941971496, lat: 44.03565210040733 },
        { lng: -79.61315572424094, lat: 44.04221288579325 },
        { lng: -79.61392422976282, lat: 44.04849443500629 },
        { lng: -79.60405531895238, lat: 44.04930743030317 },
        { lng: -79.59224438629472, lat: 44.05423727427666 },
        { lng: -79.58275144115632, lat: 44.05997235203529 },
        { lng: -79.57020150377292, lat: 44.066804184598624 },
        { lng: -79.56449528415057, lat: 44.07254245433299 },
        { lng: -79.55765156639033, lat: 44.07554777982995 },
        { lng: -79.55270765166372, lat: 44.0864754573532 },
        { lng: -79.55726841694407, lat: 44.088933044738184 },
        { lng: -79.55308605289791, lat: 44.095215182569234 },
        { lng: -79.55042447077736, lat: 44.099585079651064 },
        { lng: -79.54509634485535, lat: 44.142981789651344 },
        { lng: -79.53255093582592, lat: 44.151180807696846 },
        { lng: -79.52342345010037, lat: 44.1593664520131 },
        { lng: -79.51733917311844, lat: 44.1661863632616 },
        { lng: -79.5154376918821, lat: 44.176824402399916 },
        { lng: -79.51886035810811, lat: 44.18200634172658 },
        { lng: -79.51733917311844, lat: 44.18582432138504 },
        { lng: -79.51581798812951, lat: 44.19291419901228 },
        { lng: -79.51962055615472, lat: 44.1959135164951 },
        { lng: -79.51467709938724, lat: 44.203820037750035 },
        { lng: -79.51746133313588, lat: 44.28551774676899 },
        { lng: -79.50167104455122, lat: 44.30914817238806 },
        { lng: -79.49449364064951, lat: 44.34200946654323 },
        { lng: -79.47870335206487, lat: 44.3656171510228 },
        { lng: -79.44999373645672, lat: 44.441507786752084 },
        { lng: -79.46291197870664, lat: 44.44867672796431 },
        { lng: -79.24588316424826, lat: 44.46082008043018 },
        { lng: -79.25947291929772, lat: 44.45265158477275 },
        { lng: -79.24659841451414, lat: 44.44346066130072 },
        { lng: -79.23300865946467, lat: 44.427117670951844 },
        { lng: -79.15565101275048, lat: 44.26291140582302 },
        { lng: -79.32801769562995, lat: 44.22338089498086 },
        { lng: -79.2380048201915, lat: 44.01396537474332 },
        { lng: -79.23779611772424, lat: 44.012404976898665 },
        { lng: -79.23541360774965, lat: 44.010098561970665 },
        { lng: -79.23572273086421, lat: 44.00838824711812 },
        { lng: -79.22207139737735, lat: 43.97693042015612 },
        { lng: -79.21383511411578, lat: 43.95194532394663 },
        { lng: -79.18573424783739, lat: 43.890806228033966 },
        { lng: -79.17040274929357, lat: 43.85567435898608 },
        { lng: -79.4700942831279, lat: 43.78728966777882 },
        { lng: -79.59806149961744, lat: 43.75906613290772 },
        { lng: -79.63625468974573, lat: 43.75075894998258 },
        { lng: -79.63614882239432, lat: 43.75078675862733 },
        { lng: -79.63614882239432, lat: 43.75077980646711 },
        { lng: -79.63630281126949, lat: 43.750751997819606 },
      ],

      name: "Durham",
    },
    Hamilton: {
      paths: [
        { lng: -79.7940265245546, lat: 43.29899463668522 },
        { lng: -79.78137803525914, lat: 43.27869129863615 },
        { lng: -79.77030266266962, lat: 43.264839350368334 },
        { lng: -79.76313567508865, lat: 43.25772276695267 },
        { lng: -79.7484152852853, lat: 43.24718880032344 },
        { lng: -79.73577273097571, lat: 43.24500537802072 },
        { lng: -79.7129485166096, lat: 43.23739769309398 },
        { lng: -79.69604127827807, lat: 43.236303586541936 },
        { lng: -79.67462520951878, lat: 43.231102215469775 },
        { lng: -79.66579860629545, lat: 43.226720735914654 },
        { lng: -79.65322257167661, lat: 43.22315947605108 },
        { lng: -79.62822122126325, lat: 43.228912788980494 },
        { lng: -79.62236471249125, lat: 43.225850063563996 },
        { lng: -79.65048427812432, lat: 43.16168685935983 },
        { lng: -79.65823461973461, lat: 43.14413681329529 },
        { lng: -79.71008352469158, lat: 43.156389818926954 },
        { lng: -79.75391030962192, lat: 43.05021650251706 },
        { lng: -79.9362858199557, lat: 43.114858518095815 },
        { lng: -80.12209112976781, lat: 43.182169229725474 },
        { lng: -80.20940042165796, lat: 43.216733024323304 },
        { lng: -80.25083580720428, lat: 43.33737686993098 },
        { lng: -80.25242963056601, lat: 43.34286205483721 },
        { lng: -80.21609620291585, lat: 43.34768124835887 },
        { lng: -80.23113058124189, lat: 43.39356096408051 },
        { lng: -80.07856635798582, lat: 43.41833930809767 },
        { lng: -80.08339967579246, lat: 43.43587475108262 },
        { lng: -80.03374022160425, lat: 43.470817706340625 },
        { lng: -79.9601660464653, lat: 43.4177719107513 },
        { lng: -79.86047991182859, lat: 43.34762661518988 },
        { lng: -79.8724570684565, lat: 43.33409561170279 },
        { lng: -79.88191046119996, lat: 43.328295605776276 },
        { lng: -79.88433561279065, lat: 43.32991235570509 },
        { lng: -79.91165021342364, lat: 43.30800812853528 },
        { lng: -79.88952939519169, lat: 43.29147342627044 },
        { lng: -79.88632269745574, lat: 43.29191090561767 },
        { lng: -79.88440576921336, lat: 43.289649524665435 },
        { lng: -79.88240379559834, lat: 43.29110878361138 },
        { lng: -79.88340889301088, lat: 43.29300529174603 },
        { lng: -79.88210793725241, lat: 43.294172107323504 },
        { lng: -79.8806955734313, lat: 43.29315173944045 },
        { lng: -79.88080014701009, lat: 43.29220305832666 },
        { lng: -79.87900673562041, lat: 43.294025708870265 },
        { lng: -79.8756072464596, lat: 43.2944625021326 },
        { lng: -79.88245045894382, lat: 43.290954698528225 },
        { lng: -79.87532699914699, lat: 43.28865360626088 },
        { lng: -79.87530270464413, lat: 43.27941550673427 },
        { lng: -79.7993311762365, lat: 43.29583395056025 },
        { lng: -79.79402660548509, lat: 43.298994578447605 },
      ],

      name: "Halton",
    },
  };

  const mapUnavailable = mapFailed || Boolean(loadError);
  const fallbackLocation =
    searchQuery.trim() || new URLSearchParams(location.search).get("location") || "";
  const fallbackBase = filters.listingType === "lease" ? "/lease/all" : "/sale/all";
  const fallbackPath = fallbackLocation
    ? `${fallbackBase}?location=${encodeURIComponent(fallbackLocation)}`
    : fallbackBase;

  return (
    <div className="relative" style={{ zIndex: 1 }}>
      <AnimatePresence>
        {isMapLoading && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 4 }}
            exit={{ opacity: 0, height: 0 }}
            className="fixed top-0 left-0 right-0 z-[2000] bg-[#87BCFF]/30 overflow-hidden"
          >
            <motion.div
              className="h-full bg-[#87BCFF]"
              initial={{ width: 0 }}
              animate={{ width: `${loadingProgress}%` }}
              transition={{ duration: 0.3 }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Container */}
      <div
        className="relative z-[1000] w-full p-2 sm:p-2"
        style={{ position: "relative" }}
      >
        <div className="flex flex-row items-stretch gap-2 md:gap-4 p-0.5 bg-white/80 backdrop-blur-md shadow-lg rounded-lg md:rounded-xl border border-[#87BCFF]">
          {/* Input Container */}
          <div className="relative min-w-0 flex-1" ref={searchContainerRef}>
            <MapPin className="pointer-events-none absolute left-2 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400 md:left-3 md:h-6 md:w-6" />
            <input
              type="text"
              ref={searchInputRef}
              value={capitalizeInput(searchQuery)}
              onChange={handleSearchChange}
              onFocus={() => setShowSuggestions(true)}
              onKeyPress={(e) => e.key === "Enter" && handleSubmit()}
              onKeyDown={(e) => e.key === "Escape" && setShowSuggestions(false)}
              aria-label="Search the map by city, address, or listing ID"
              placeholder="City or address"
              enterKeyHint="search"
              className="h-11 w-full pl-8 pr-2 py-2 text-base md:h-auto md:pl-10 md:pr-4 rounded-md bg-white/90 shadow-sm focus:ring-0 focus:outline-none transition-all"
            />

            {/* Suggestions Dropdown */}
            <AnimatePresence>
              {showSuggestions && suggestedResults.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute left-0 top-full z-[1001] mt-2 w-[calc(100vw-1.5rem)] max-w-full min-w-[min(18rem,calc(100vw-1.5rem))] bg-white border border-gray-300 rounded-md shadow-lg max-h-[min(15rem,45dvh)] overflow-y-auto overscroll-contain"
                >
                  {suggestedResults.map((result, index) => (
                    <button
                      key={index}
                      type="button"
                      className="min-h-11 w-full text-left px-4 py-2 hover:bg-gray-100 border-b border-gray-200"
                      onClick={() => {
                        setSearchQuery(result.address || result.id);
                        trackSearch(result.address || result.id, {
                          source: "map",
                          searchType: "suggestion",
                        });
                        handleSearchResult({
                          ...result,
                          ListingKey: result.id,
                          UnparsedAddress: result.address,
                          ListPrice: result.price,
                          BedroomsTotal: result.bedrooms,
                          BathroomsTotalInteger: result.bathrooms,
                          PropertySubType: result.type,
                        });
                      }}
                    >
                      <div className="font-medium text-sm text-gray-900">
                        {result.address || `Property ID: ${result.id}`}
                      </div>
                      {result.price && (
                        <div className="text-xs text-gray-500">
                          ${result.price.toLocaleString()}
                        </div>
                      )}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            ref={searchButtonRef}
            type="button"
            aria-label="Search"
            onClick={() => handleSubmit()}
            className="min-h-11 min-w-11 shrink-0 bg-[#87BCFF] text-black px-3 py-2 md:min-h-0 md:px-6 md:py-2.5 rounded-md md:rounded-lg hover:bg-[#7FB1F0] transition-colors flex items-center justify-center gap-2 text-sm md:text-base font-medium shadow-md"
          >
            <Search className="w-4 h-4 md:w-5 md:h-5" />
            <span className="hidden sm:inline">Search</span>
          </button>

          <button
            ref={filterButtonRef}
            type="button"
            aria-label="Filters"
            aria-expanded={showFilters}
            aria-controls="map-filters"
            onClick={() => setShowFilters(!showFilters)}
            className={`min-h-11 min-w-11 shrink-0 px-3 py-2 rounded-md flex items-center justify-center gap-2 md:min-h-0 ${
              hasActiveFilters()
                ? "bg-[#87BCFF] text-black"
                : "bg-gray-200 text-gray-800 hover:bg-gray-300"
            } transition-colors`}
          >
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">Filters</span>
            {showFilters ? (
              <ChevronUp className="hidden w-4 h-4 sm:block" />
            ) : (
              <ChevronDown className="hidden w-4 h-4 sm:block" />
            )}
          </button>
        </div>

        {/* Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              id="map-filters"
              role="region"
              aria-label="Map filters"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setShowFilters(false);
                  filterButtonRef.current?.focus();
                }
              }}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="map-filter-panel overflow-hidden bg-white rounded-lg shadow-lg mt-2 border border-gray-200"
            >
              <div className="max-h-[min(60dvh,32rem)] overflow-y-auto overscroll-contain p-4 space-y-0 md:max-h-none">
                <div className="mb-2 flex justify-between items-center md:mb-0">
                  <h3 className="font-semibold text-gray-800 md:hidden">Filters</h3>
                  {hasActiveFilters() && (
                    <button
                      onClick={clearFilters}
                      type="button"
                      className="text-sm text-gray-600 hover:text-gray-800 flex items-center gap-1"
                    >
                      <X className="w-4 h-4" />
                      Clear all
                    </button>
                  )}
                </div>

                <div className="space-y-4 md:space-y-1">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Property Type
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {[
                        "Detached",
                        "Semi",
                        "Condo",
                        "Townhouse",
                        "Commercial",
                      ].map((type) => (
                        <button
                          key={type}
                          onClick={() => updateFilter("propertyType", type)}
                          className={`px-3 py-1 text-sm rounded-md transition-colors ${
                            filters.propertyType === type
                              ? "bg-[#87BCFF] text-black"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Bedrooms
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={`bed-${num}`}
                          onClick={() => updateFilter("bedrooms", num)}
                          className={`px-3 py-1 text-sm rounded-md flex items-center gap-1 transition-colors ${
                            filters.bedrooms === num
                              ? "bg-[#87BCFF] text-black"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                          }`}
                        >
                          {num === 5 ? "5+" : num}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Bathrooms
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={`bath-${num}`}
                          onClick={() => updateFilter("bathrooms", num)}
                          className={`px-3 py-1 text-sm rounded-md flex items-center gap-1 transition-colors ${
                            filters.bathrooms === num
                              ? "bg-[#87BCFF] text-black"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                          }`}
                        >
                          {num === 5 ? "5+" : num}
                        </button>
                      ))}
                    </div>
                  </div>

                  {hasAccess ? (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-gray-700">
                        Price Range
                      </h4>
                      <div className="flex gap-2 items-center">
                        <input
                          type="number"
                          className="w-full min-w-0 p-2 border border-gray-300 rounded-md text-sm"
                          placeholder="Min"
                          aria-label="Minimum price"
                          inputMode="numeric"
                          value={localPriceRange[0] || ""}
                          onChange={(e) =>
                            handlePriceRangeChange(
                              e.target.value,
                              localPriceRange[1]
                            )
                          }
                          step="10000"
                        />
                        <span className="text-gray-400">-</span>
                        <input
                          type="number"
                          className="w-full min-w-0 p-2 border border-gray-300 rounded-md text-sm"
                          placeholder="Max"
                          aria-label="Maximum price"
                          inputMode="numeric"
                          value={
                            localPriceRange[1] === 10000000
                              ? ""
                              : localPriceRange[1] || ""
                          }
                          onChange={(e) =>
                            handlePriceRangeChange(
                              localPriceRange[0],
                              e.target.value === "" ? 10000000 : e.target.value
                            )
                          }
                          step="10000"
                        />
                      </div>
                      <p className="text-xs text-gray-500">
                        {formatCurrency(localPriceRange[0] || 0)} –{" "}
                        {formatCurrency(localPriceRange[1] || 10000000)}
                      </p>
                    </div>
                  ) : null}

                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Parking Spaces
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4, 5].map((num) => (
                        <button
                          key={`parking-${num}`}
                          onClick={() => updateFilter("parking", num)}
                          className={`px-3 py-1 text-sm rounded-md flex items-center gap-1 transition-colors ${
                            filters.parking === num
                              ? "bg-[#87BCFF] text-black"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                          }`}
                        >
                          {num === 5 ? "5+" : num}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Listing Type
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => updateFilter("listingType", "sale")}
                        className={`px-3 py-1 text-sm rounded-md transition-colors ${
                          filters.listingType === "sale"
                            ? "bg-[#87BCFF] text-black"
                            : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                        }`}
                      >
                        For Sale
                      </button>
                      <button
                        onClick={() => updateFilter("listingType", "lease")}
                        className={`px-3 py-1 text-sm rounded-md transition-colors ${
                          filters.listingType === "lease"
                            ? "bg-[#87BCFF] text-black"
                            : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                        }`}
                      >
                        For Lease
                      </button>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      Basement
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {["Finished", "Unfinished", "Walkout"].map((type) => (
                        <button
                          key={`basement-${type}`}
                          onClick={() =>
                            updateFilter("basement", type.toLowerCase())
                          }
                          className={`px-3 py-1 text-sm rounded-md transition-colors ${
                            filters.basement === type.toLowerCase()
                              ? "bg-[#87BCFF] text-black"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      sqft
                    </h4>

                    <select aria-label="Square footage" className="w-full p-2 border rounded text-sm">
                      <option value="<700">&lt; 700</option>
                      <option value="700-1100">700 – 1,100</option>
                      <option value="1100-1500">1,100 – 1,500</option>
                      <option value="1500-2000">1,500 – 2,000</option>
                      <option value="2000-2500">2,000 – 2,500</option>
                      <option value="2500-3000">2,500 – 3,000</option>
                      <option value="3000-3500">3,000 – 3,500</option>
                      <option value="3500+">3,500 – 5,000+</option>
                    </select>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Map Container */}
      <div
        ref={mapShellRef}
        className="map-shell w-full flex flex-col items-center sm:p-4 gap-4 "
        style={{
          position: "relative",
          zIndex: 0,
        }}
      >
        {mapUnavailable ? (
          <div role="alert" className="mx-4 my-6 flex max-w-md flex-col items-center rounded-xl border border-[#e4e9ef] bg-[#f8fafc] px-4 py-8 text-center">
            <MapPin className="h-8 w-8 text-[#2864a5]" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-semibold text-[#142333]">The map is unavailable right now</h2>
            <p className="mt-1 text-sm text-[#697586]">
              You can still browse {filters.listingType === "lease" ? "homes for lease" : "homes for sale"}
              {fallbackLocation ? ` in ${fallbackLocation}` : ""} in the list view.
            </p>
            <Link to={fallbackPath} className="site-button mt-4">
              View listings
            </Link>
          </div>
        ) : isLoaded ? (
          <div className="map-canvas w-full">
          <GoogleMap
            mapContainerStyle={containerStyle}
            center={DEFAULT_CENTER}
            zoom={15}
            onLoad={onLoad}
            onIdle={onIdle}
            onClick={onMapClick}
            options={{
              disableDefaultUI: true,
              gestureHandling: "greedy",
            }}
          >
            {/* Render region boundaries */}
            {isLoaded && (
              <>
                {Object.values(regionBoundaries).map((region, index) => (
                  <Polygon
                    key={`region-${index}`}
                    paths={region.paths}
                    options={{
                      strokeColor: getColorForRegion(region.name),
                      strokeOpacity: 0.8,
                      strokeWeight: 2,
                      fillColor: getColorForRegion(region.name),
                      fillOpacity: 0,
                      clickable: false,
                    }}
                  />
                ))}
              </>
            )}

            {/* Render clusters and individual markers */}

            {/* // In your GoogleMap component, update the Marker components like this: */}
            {clusters.map((cluster) => {
              const [longitude, latitude] = cluster.geometry.coordinates;
              const { cluster: isCluster, point_count: pointCount } =
                cluster.properties;

              if (isCluster) {
                return (
                  <Marker
                    key={`cluster-${cluster.id}`}
                    position={{ lat: latitude, lng: longitude }}
                    onClick={() => handleClusterClick(cluster)}
                    icon={{
                      url: `data:image/svg+xml;utf-8,${encodeURIComponent(
                        `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="18" fill="#397DCD" stroke="#FFF" stroke-width="2"/>
              <text x="20" y="25" font-family="Arial" font-size="14" fill="white" text-anchor="middle" font-weight="bold">${pointCount}</text>
            </svg>`
                      )}`,
                      scaledSize: new window.google.maps.Size(40, 40),
                    }}
                  />
                );
              }
              // Proper price formatting function
              const formatPrice = (price) => {
                if (!price || isNaN(price)) return "";
                const priceInMillions = price / 1000000;
                // Show 1 decimal place if less than 10M, otherwise show as integer
                return priceInMillions < 10
                  ? `$${priceInMillions.toFixed(1)}M`
                  : `$${Math.round(priceInMillions)}M`;
              };

              const priceText = hasAccess
                ? formatPrice(cluster.properties.ListPrice) || "N/A"
                : "••••";

              // Small elegant marker with price

              return (
                <Marker
                  key={`property-${cluster.properties.propertyId}`}
                  position={{ lat: latitude, lng: longitude }}
                  onClick={() => {
                    if (!hasAccess) return;
                    const key =
                      cluster.properties?.ListingKey ||
                      cluster.properties?.propertyId;
                    if (key) {
                      const property = { ...cluster.properties, ListingKey: key };
                      trackPropertyClick(property, {
                        source: "map",
                        gated: false,
                        address: property.publicAddress || property.UnparsedAddress || "",
                      });
                      window.location.href = propertyPath(property);
                      return;
                    }
                    setSelectedProperty({
                      position: { lat: latitude, lng: longitude },
                      data: cluster.properties,
                    });
                  }}
                  icon={{
                    url: `data:image/svg+xml;base64,${btoa(
                      `<svg xmlns="http://www.w3.org/2000/svg" width="50" height="40" viewBox="0 0 93 40">
          <g>
            <path d="M4 0h85c2.2 0 4 1.8 4 4v24c0 2.2-1.8 4-4 4H54L46.5 40 39 32H4c-2.2 0-4-1.8-4-4V4C0 1.8 1.8 0 4 0z" fill="#397DCD"/>
            <text x="46.5" y="20" font-family="Arial" font-size="13" fill="white" text-anchor="middle" font-weight="bold">${priceText}</text>
          </g>
        </svg>`
                    )}`,
                    scaledSize: new window.google.maps.Size(80, 40),
                  }}
                />
              );
            })}
            {selectedProperty && (
              <InfoWindow
                position={selectedProperty.position}
                onCloseClick={() => setSelectedProperty(null)}
              >
                <div className="p-3 w-[min(60vw,300px)] sm:min-w-[200px] sm:max-w-[300px] bg-white rounded-xl shadow-lg border border-gray-100">
                  <h3 className="text-base font-semibold text-gray-800 mb-2">
                    Property Details
                  </h3>

                  {/* Media Gallery */}
                  <div className="mb-3">
                    {(() => {
                      const listingKey =
                        selectedProperty.data.ListingKey ||
                        selectedProperty.data._id;
                      const isLoading = imageLoadingStates[listingKey];
                      const propertyMedia = mediaData[listingKey] || [];

                      if (isLoading) {
                        return (
                          <div className="h-32 flex items-center justify-center bg-gray-100 rounded-lg">
                            <div className="animate-pulse text-gray-500">
                              Loading images...
                            </div>
                          </div>
                        );
                      }

                      if (propertyMedia.length === 0) {
                        return (
                          <div className="h-32 flex items-center justify-center bg-gray-100 rounded-lg">
                            <div className="text-gray-500">
                              No images available
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="relative h-40 sm:h-48 w-full overflow-hidden rounded-lg">
                          <div className="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory space-x-2 p-1">
                            {propertyMedia.map((media, index) => (
                              <div
                                key={index}
                                className="flex-shrink-0 w-full h-full snap-center"
                              >
                                <img
                                  src={media.url}
                                  alt={media.description}
                                  className="h-full w-full object-cover rounded"
                                  onError={(e) => {
                                    console.error(
                                      "Error loading image:",
                                      media.url
                                    );
                                    e.target.onerror = null;
                                    e.target.src =
                                      "https://via.placeholder.com/300?text=Image+Not+Available";
                                  }}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Property Details */}
                  <div className="text-xs text-gray-600 space-y-1">
                    <div>
                      <span className="font-medium text-gray-700">
                        Address:
                      </span>
                      <br />
                      {formatAddress(selectedProperty.data.UnparsedAddress)}
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">
                        Bedrooms:
                      </span>{" "}
                      {selectedProperty.data.ListingKey
                        ? listingBedrooms(selectedProperty.data)
                        : selectedProperty.data.BedroomsTotal || "N/A"}
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">
                        Bathrooms:
                      </span>{" "}
                      {selectedProperty.data.ListingKey
                        ? listingBathrooms(selectedProperty.data)
                        : selectedProperty.data.BathroomsTotalInteger || "N/A"}
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Price:</span>{" "}
                      $
                      {selectedProperty.data.ListPrice?.toLocaleString() ||
                        "N/A"}
                    </div>
                  </div>

                  {/* View Button */}
                  <button
                    onClick={() => {
                      const propertyId =
                        selectedProperty?.data?._id ||
                        selectedProperty?.data?.ListingKey;
                      let cleanAddress = propertyId
                        ? localStorage.getItem(`propertyAddress:${propertyId}`)
                        : null;

                      if (!cleanAddress) {
                        const address =
                          selectedProperty?.data?.UnparsedAddress || "";
                        const commaIndices = [];
                        let index = -1;
                        while (
                          (index = address.indexOf(",", index + 1)) !== -1
                        ) {
                          commaIndices.push(index);
                        }

                        cleanAddress =
                          commaIndices.length >= 2
                            ? address.substring(0, commaIndices[1]).trim()
                            : commaIndices.length === 1
                            ? address.substring(0, commaIndices[0]).trim()
                            : address;

                        cleanAddress = cleanAddress
                          .replace(/[#,]/g, "")
                          .replace(/\s+/g, " ")
                          .trim();
                      }

                      if (!hasAccess) return;
                      trackPropertyClick(
                        { ...selectedProperty.data, ListingKey: propertyId },
                        { source: "map", gated: false, address: cleanAddress || "" }
                      );
                      window.location.href = `/search/all?location=${encodeURIComponent(
                        cleanAddress
                      )}`;
                    }}
                    className="mt-3 w-full bg-[#397DCD] hover:bg-[#24558F] text-white min-h-11 text-sm font-semibold py-2 rounded-md transition-all"
                  >
                    View Property
                  </button>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
          </div>
        ) : (
          <div role="status" className="map-canvas flex w-full items-center justify-center bg-gray-100 text-gray-600">Loading map…</div>
        )}
      </div>
    </div>
  );
};

export default MapFromDatabase;
