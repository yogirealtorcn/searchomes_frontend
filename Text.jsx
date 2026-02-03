import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  GoogleMap,
  Marker,
  InfoWindow,
  useJsApiLoader,
} from "@react-google-maps/api";
import { MarkerClusterer } from "@googlemaps/markerclusterer";
import { ArrowRight, MapPin, Search, Filter, X, ChevronDown, ChevronUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { API_BASE_URL } from "./src/config";

const containerStyle = {
  width: "100%",
  height: "700px",
};

const DEFAULT_CENTER = { lat: 43.6532, lng: -79.3832 };
const API_URL = `${API_BASE_URL}/api/proxy/Property`;
const GEOCODE_API = "https://maps.googleapis.com/maps/api/geocode/json?address=";
const BATCH_SIZE = 200;
const SEARCH_ZOOM_LEVEL = 16;

const MapComponent = () => {
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: "AIzaSyDlKnAJi9hC3r16lY5FXqm7_zHOQ760yHk",
    libraries: ["places"],
  });

  const [properties, setProperties] = useState([]);
  const [locations, setLocations] = useState([]);
  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [filters, setFilters] = useState({
    propertyType: null,
    bedrooms: null,
    bathrooms: null,
    parking: null
  });
  const [skip, setSkip] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(12);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestedResults, setSuggestedResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchMarkers, setSearchMarkers] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  
  const mapRef = useRef(null);
  const clustererRef = useRef(null);
  const isFetching = useRef(false);
  const searchInputRef = useRef(null);
  const searchContainerRef = useRef(null);
  const geocodeCache = useRef(new Map());

  const navigate = useNavigate();

  // Debounce function to limit API calls
  const debounce = (func, delay) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => func.apply(this, args), delay);
    };
  };

  // Capitalize first letter of each word
  const capitalizeWords = (str) => {
    return str?.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase()) || '';
  };

  // Check if input is a Canadian postal code
  const isPostalCode = (str) => {
    return /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(str);
  };

  // Check if input is a listing ID or key
  const isListingId = (str) => {
    return /^[A-Za-z]\d+$/.test(str);
  };

  // Geocode address with caching
  const geocodeAddress = async (address) => {
    if (!address) return null;
    
    const cacheKey = address.toLowerCase().trim();
    if (geocodeCache.current.has(cacheKey)) {
      return geocodeCache.current.get(cacheKey);
    }

    try {
      const response = await fetch(
        `${GEOCODE_API}${encodeURIComponent(address)}&key=AIzaSyDlKnAJi9hC3r16lY5FXqm7_zHOQ760yHk`
      );
      const data = await response.json();
      
      if (data.results.length > 0) {
        const { lat, lng } = data.results[0].geometry.location;
        const result = { lat, lng };
        geocodeCache.current.set(cacheKey, result);
        return result;
      }
    } catch (error) {
      console.error("Geocoding error:", error);
    }
    return null;
  };

  // Build property type filter
  const buildPropertyTypeFilter = () => {
    if (!filters.propertyType) return "";
    
    const filterParts = [];
    
    if (filters.propertyType === "Residential") {
      filterParts.push(`PropertyType eq 'Residential'`);
    } else if (filters.propertyType === "Residential Freehold") {
      filterParts.push(`PropertyType eq 'Residential Freehold'`);
    } else if (filters.propertyType === "Detached") {
      filterParts.push(`PropertySubType eq 'Detached'`);
    } else if (filters.propertyType === "Condo" || filters.propertyType === "Condo Apartment") {
      filterParts.push(`(PropertySubType eq 'Condo' OR PropertyType eq 'Condo Apartment')`);
    } else if (filters.propertyType === "Multiplex") {
      filterParts.push(`PropertySubType eq 'Multiplex'`);
    } else if (filters.propertyType === "Townhouse" || filters.propertyType === "Townhouse Apartment") {
      filterParts.push(`(PropertySubType eq 'Townhouse' OR PropertyType eq 'Townhouse Apartment')`);
    } else if (filters.propertyType === "Apartment") {
      filterParts.push(`PropertySubType eq 'Apartment'`);
    } else if (filters.propertyType === "Commercial") {
      filterParts.push(`PropertyType eq 'Commercial'`);
    }
    
    return filterParts.length > 0 ? ` and (${filterParts.join(' OR ')})` : "";
  };

  // Build numeric filters
  const buildNumericFilters = () => {
    const filterParts = [];
    
    if (filters.bedrooms) {
      filterParts.push(`BedroomsTotal ge ${filters.bedrooms}`);
    }
    
    if (filters.bathrooms) {
      filterParts.push(`BathroomsTotalInteger ge ${filters.bathrooms}`);
    }
    
    if (filters.parking) {
      filterParts.push(`ParkingSpaces ge ${filters.parking}`);
    }
    
    return filterParts.length > 0 ? ` and (${filterParts.join(' and ')})` : "";
  };

  // Update filter state
  const updateFilter = (type, value) => {
    setFilters(prev => ({
      ...prev,
      [type]: prev[type] === value ? null : value
    }));
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      propertyType: null,
      bedrooms: null,
      bathrooms: null,
      parking: null
    });
  };

  // Check if any filter is active
  const hasActiveFilters = () => {
    return Object.values(filters).some(val => val !== null);
  };

  // Fetch suggestions with debouncing
  const fetchSuggestions = useCallback(
    debounce(async (query) => {
      if (!query || query.length < 2) {
        setSuggestedResults([]);
        return;
      }

      setLoading(true);
      try {
        let formattedQuery = query;
        if (!isPostalCode(query) && !isListingId(query)) {
          formattedQuery = capitalizeWords(query);
        }

        const propertyTypeFilterStr = buildPropertyTypeFilter();
        const numericFiltersStr = buildNumericFilters();
        
        const response = await fetch(
          `${API_URL}?$top=5&$filter=contains(City, '${formattedQuery}')` +
            ` or contains(CityRegion, '${formattedQuery}')` +
            ` or contains(CrossStreet, '${formattedQuery}')` +
            ` or contains(UnparsedAddress, '${formattedQuery}')` +
            ` or contains(PostalCode, '${formattedQuery.replace(/\s+/g, "")}')` +
            ` or contains(ListingKey, '${formattedQuery}')` +
            `${propertyTypeFilterStr}` +
            `${numericFiltersStr}`
        );

        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);

        const data = await response.json();
        const uniqueResults = new Map();

        data.value?.forEach((item) => {
          const shouldSkip = (value) => !value || value.trim() === "#" || value.trim().startsWith("# ");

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
            const formattedAddress = address.split(",").slice(0, 2).join(",").trim();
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

        setSuggestedResults(Array.from(uniqueResults.values()));
      } catch (error) {
        console.error("Error fetching property suggestions:", error);
        setSuggestedResults([]);
      } finally {
        setLoading(false);
      }
    }, 300),
    [filters]
  );

  // Handle search input changes
  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    setShowSuggestions(true);
    fetchSuggestions(query);
  };

  // Handle form submission
  const handleSubmit = async (location = searchQuery) => {
    if (!location.trim()) return;
    setShowSuggestions(false);
    setSearchMarkers([]);

    try {
      const propertyTypeFilterStr = buildPropertyTypeFilter();
      const numericFiltersStr = buildNumericFilters();
      
      const foundProperty = properties.find(
        (prop) =>
          prop.UnparsedAddress?.includes(location) ||
          prop.PostalCode?.replace(/\s+/g, "") === location.replace(/\s+/g, "") ||
          prop.ListingKey === location
      );

      if (foundProperty) {
        const coordinates = await geocodeAddress(foundProperty.UnparsedAddress);
        if (coordinates) {
          handleSearchResult(coordinates, foundProperty);
          return;
        }
      }

      const response = await fetch(
        `${API_URL}?$filter=(UnparsedAddress eq '${location}'` +
        ` or PostalCode eq '${location.replace(/\s+/g, "")}'` +
        ` or ListingKey eq '${location}')` +
        `${propertyTypeFilterStr}` +
        `${numericFiltersStr}`
      );
      const data = await response.json();

      if (data.value?.length > 0) {
        const property = data.value[0];
        const coordinates = await geocodeAddress(property.UnparsedAddress);
        if (coordinates) {
          handleSearchResult(coordinates, property);
          return;
        }
      }

      const coordinates = await geocodeAddress(location);
      if (coordinates) {
        handleSearchResult(coordinates);
      } else {
        alert("Location not found");
      }
    } catch (error) {
      console.error("Error searching for location:", error);
      alert("Error searching for location");
    }
  };

  const handleSearchResult = (coordinates, propertyData = null) => {
    const newCenter = { lat: coordinates.lat, lng: coordinates.lng };
    setCenter(newCenter);
    setZoomLevel(SEARCH_ZOOM_LEVEL);
    
    setSearchMarkers([{ 
      position: newCenter, 
      propertyData,
      icon: {
        url: "http://maps.google.com/mapfiles/ms/icons/red-dot.png",
        scaledSize: new window.google.maps.Size(40, 40)
      }
    }]);
    
    if (mapRef.current) {
      mapRef.current.panTo(newCenter);
      mapRef.current.setZoom(SEARCH_ZOOM_LEVEL);
    }
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchPropertyData = async (reset = false) => {
    if (isFetching.current) return;
    isFetching.current = true;

    try {
      const skipValue = reset ? 0 : skip;
      const propertyTypeFilterStr = buildPropertyTypeFilter();
      const numericFiltersStr = buildNumericFilters();
      
      const response = await fetch(
        `${API_URL}?$top=${BATCH_SIZE}&$skip=${skipValue}` +
        `${propertyTypeFilterStr || numericFiltersStr ? `&$filter=${(propertyTypeFilterStr + numericFiltersStr).substring(5)}` : ''}`
      );
      const data = await response.json();
      
      if (reset) {
        setSkip(BATCH_SIZE);
        setProperties(data.value || []);
        setLocations([]);
      } else {
        setSkip(prev => prev + BATCH_SIZE);
      }

      if (!data.value?.length) return;

      setProperties(prev => [...(reset ? [] : prev), ...data.value]);

      const geocodedLocations = await Promise.allSettled(
        data.value.map(async (item, index) => {
          const coordinates = await geocodeAddress(item.UnparsedAddress);
          return coordinates ? { 
            lat: coordinates.lat, 
            lng: coordinates.lng, 
            propertyIndex: index + skipValue 
          } : null;
        })
      );

      const validLocations = geocodedLocations
        .filter(result => result.status === "fulfilled" && result.value)
        .map(result => result.value);

      setLocations(prev => [...(reset ? [] : prev), ...validLocations]);
    } catch (error) {
      console.error("Error fetching property data:", error);
    } finally {
      isFetching.current = false;
    }
  };

  useEffect(() => {
    fetchPropertyData();
  }, [filters]);

  useEffect(() => {
    if (mapRef.current && locations.length > 0) {
      const markers = locations.map(
        location => new window.google.maps.Marker({
          position: location,
          clickable: true,
        })
      );

      markers.forEach((marker, index) => {
        marker.addListener("click", () => {
          setSelectedProperty({
            position: locations[index],
            propertyData: properties[locations[index].propertyIndex],
          });
        });
      });

      if (!clustererRef.current) {
        clustererRef.current = new MarkerClusterer({
          markers,
          map: mapRef.current,
        });
      } else {
        clustererRef.current.clearMarkers();
        clustererRef.current.addMarkers(markers);
      }
    }
  }, [locations, properties]);

  const onLoad = useCallback(
    (map) => {
      mapRef.current = map;
      map.addListener("zoom_changed", () => {
        const newZoom = map.getZoom();
        setZoomLevel(newZoom);

        if (newZoom > zoomLevel && !isFetching.current) {
          fetchPropertyData();
        }
      });
    },
    [zoomLevel]
  );

  const onMapClick = useCallback(() => {
    setSelectedProperty(null);
  }, []);

  const MemoizedMarker = React.memo(({ position, onClick, icon }) => (
    <Marker position={position} onClick={onClick} icon={icon} />
  ));

  return (
    <div className="w-full flex flex-col justify-center items-center sm:p-4 relative">
      {/* Search Container */}
      <div className="w-full max-w-4xl px-2 mb-4 z-10 relative" ref={searchContainerRef}>
        <div className="relative w-full flex flex-row items-stretch gap-2 md:gap-4 p-0.5 bg-white/80 backdrop-blur-md shadow-lg rounded-lg md:rounded-xl border border-[#FFBB9B]">
          {/* Input Container */}
          <div className="relative flex-1">
            <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              ref={searchInputRef}
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Search city, address, or ID..."
              className="w-full pl-10 pr-4 py-2 md:py-2 text-sm md:text-base rounded-md bg-white/90 shadow-sm focus:ring-0 focus:outline-none transition-all"
            />
          </div>

          {/* Search Button */}
          <button
            onClick={() => handleSubmit()}
            className="bg-[#FFBB9B] text-white px-4 py-2 md:px-6 md:py-2.5 rounded-md md:rounded-lg hover:bg-orange-300 transition-colors flex items-center justify-center gap-2 text-sm md:text-base font-medium shadow-md"
          >
            <Search className="w-4 h-4 md:w-5 md:h-5" />
            <span className="hidden sm:inline">Search</span>
          </button>

          {/* Filter Button */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-3 py-2 rounded-md flex items-center justify-center gap-2 ${
              hasActiveFilters() 
                ? "bg-[#FFBB9B] text-white" 
                : "bg-gray-200 text-gray-800 hover:bg-gray-300"
            } transition-colors`}
          >
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">Filters</span>
            {showFilters ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Filters Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden bg-white rounded-lg shadow-lg mt-2 border border-gray-200"
            >
              <div className="p-4 space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-medium text-gray-800">Filters</h3>
                  {hasActiveFilters() && (
                    <button
                      onClick={clearFilters}
                      className="text-sm text-gray-600 hover:text-gray-800 flex items-center gap-1"
                    >
                      <X className="w-4 h-4" />
                      Clear all
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Property Type</h4>
                    <div className="flex flex-wrap gap-2">
                      {["Residential", "Detached", "Condo", "Townhouse", "Commercial"].map(type => (
                        <button
                          key={type}
                          onClick={() => updateFilter('propertyType', type)}
                          className={`px-3 py-1 text-sm rounded-md transition-colors ${
                            filters.propertyType === type
                              ? "bg-[#FFBB9B] text-white"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Bedrooms</h4>
                    <div className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4, 5].map(num => (
                        <button
                          key={`bed-${num}`}
                          onClick={() => updateFilter('bedrooms', num)}
                          className={`px-3 py-1 text-sm rounded-md flex items-center gap-1 transition-colors ${
                            filters.bedrooms === num
                              ? "bg-[#FFBB9B] text-white"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                          }`}
                        >
                          {num}+
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Bathrooms</h4>
                    <div className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4, 5].map(num => (
                        <button
                          key={`bath-${num}`}
                          onClick={() => updateFilter('bathrooms', num)}
                          className={`px-3 py-1 text-sm rounded-md flex items-center gap-1 transition-colors ${
                            filters.bathrooms === num
                              ? "bg-[#FFBB9B] text-white"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                          }`}
                        >
                          {num}+
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Parking Spaces</h4>
                    <div className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4, 5].map(num => (
                        <button
                          key={`parking-${num}`}
                          onClick={() => updateFilter('parking', num)}
                          className={`px-3 py-1 text-sm rounded-md flex items-center gap-1 transition-colors ${
                            filters.parking === num
                              ? "bg-[#FFBB9B] text-white"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                          }`}
                        >
                          {num}+
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Suggestions Dropdown */}
        <AnimatePresence>
          {showSuggestions && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute left-0 right-0 mt-2 bg-white rounded-lg shadow-lg divide-y divide-gray-100 overflow-hidden z-50"
            >
              <div className="p-2 max-h-80 overflow-y-auto">
                {loading ? (
                  <div className="flex justify-center items-center py-4">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
                  </div>
                ) : suggestedResults.length > 0 ? (
                  <>
                    <h3 className="text-xs font-medium text-gray-500 px-3 mb-2 sticky top-0 bg-white py-1">
                      Suggested Results
                    </h3>
                    {suggestedResults.map((result, index) => (
                      <button
                        key={`${result.type}-${result.value}-${index}`}
                        onClick={() => {
                          setSearchQuery(result.display);
                          handleSubmit(result.value);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-md flex items-center justify-between text-gray-700 transition-colors"
                      >
                        <div className="flex items-center">
                          {result.type === "listing" ? (
                            <Search className="w-4 h-4 mr-2 text-gray-400" />
                          ) : (
                            <MapPin className="w-4 h-4 mr-2 text-gray-400" />
                          )}
                          <span className="truncate max-w-[200px]">{result.display}</span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-400" />
                      </button>
                    ))}
                  </>
                ) : searchQuery.length >= 2 ? (
                  <p className="text-gray-500 text-sm text-center py-4">
                    No results found for "{searchQuery}"
                  </p>
                ) : null}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Map Container */}
      <div className="w-full relative -m-10">
        {isLoaded ? (
          <GoogleMap
            mapContainerStyle={containerStyle}
            center={center}
            zoom={zoomLevel}
            onLoad={onLoad}
            onClick={onMapClick}
            options={{
              streetViewControl: false,
              mapTypeControl: false,
              fullscreenControl: false,
            }}
          >
            {locations.map((location, index) => (
              <MemoizedMarker
                key={`prop-${index}`}
                position={location}
                onClick={() => {
                  setSelectedProperty({
                    position: location,
                    propertyData: properties[locations[index].propertyIndex],
                  });
                }}
              />
            ))}

            {searchMarkers.map((marker, index) => (
              <MemoizedMarker
                key={`search-${index}`}
                position={marker.position}
                icon={marker.icon}
                onClick={() => {
                  if (marker.propertyData) {
                    setSelectedProperty({
                      position: marker.position,
                      propertyData: marker.propertyData,
                    });
                  }
                }}
              />
            ))}

            {selectedProperty && (
              <InfoWindow
                position={selectedProperty.position}
                onCloseClick={() => setSelectedProperty(null)}
              >
                <div className="p-4 max-w-xs bg-white rounded-lg shadow-xl">
                  <h3 className="font-bold text-lg mb-2">Property Details</h3>
                  <div className="space-y-2">
                    <p className="text-sm font-medium">
                      <strong>Address:</strong> {selectedProperty.propertyData.UnparsedAddress}
                    </p>
                    
                    <div className="flex gap-4 text-sm">
                      {selectedProperty.propertyData.BedroomsTotal && (
                        <span>{selectedProperty.propertyData.BedroomsTotal} beds</span>
                      )}
                      {selectedProperty.propertyData.BathroomsTotalInteger && (
                        <span>{selectedProperty.propertyData.BathroomsTotalInteger} baths</span>
                      )}
                      {selectedProperty.propertyData.ParkingSpaces && (
                        <span>{selectedProperty.propertyData.ParkingSpaces} parking</span>
                      )}
                    </div>
                    
                    {selectedProperty.propertyData.ListPrice && (
                      <p className="text-sm font-semibold">
                        {selectedProperty.propertyData.ListPrice.toLocaleString('en-US', {
                          style: 'currency',
                          currency: 'USD',
                          maximumFractionDigits: 0
                        })}
                      </p>
                    )}
                    
                    {selectedProperty.propertyData.PropertyType && (
                      <p className="text-sm">
                        <strong>Type:</strong> {selectedProperty.propertyData.PropertyType}
                        {selectedProperty.propertyData.PropertySubType && ` (${selectedProperty.propertyData.PropertySubType})`}
                      </p>
                    )}
                    
                    <button 
                      onClick={() => navigate(`/property/${selectedProperty.propertyData.ListingKey}`)}
                      className="mt-3 w-full bg-[#FFBB9B] text-white py-1.5 px-3 rounded-md text-sm font-medium hover:bg-orange-400 transition-colors"
                    >
                      View Full Details
                    </button>
                  </div>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        ) : (
          <div className="w-full h-[700px] flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FFBB9B]"></div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapComponent;