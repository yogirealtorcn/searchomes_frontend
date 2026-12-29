import { propertyPath } from "../../utils/propertyUrl";
import React, { useEffect, useState, useCallback, useRef } from "react";
import { FaBed, FaMapMarkerAlt, FaBuilding, FaGlobe, FaMapSigns, FaBriefcase, FaRulerCombined, FaRulerVertical, FaClipboardList, FaMapPin, FaTag, FaMoneyBillWave } from "react-icons/fa";
import MortgageCalculator from "./abra/MortgageCalculator";
import InterestedButton from "./InterestedButton";
import { API_BASE_URL } from "../../config";
import { authFetch } from "../../utils/authFetch";
import { useNavigate } from "react-router-dom";
import GatedPrice from "../../components/gated/GatedPrice";
import { useAuth } from "../../context/AuthContext";
import { listingBathrooms, listingBedrooms } from "../../utils/listingCounts";

// Memoized PropertyCard to prevent unnecessary re-renders
const PropertyCard = React.memo(({ property, media, onClick }) => {
  const beds = listingBedrooms(property);
  const mediaUrl = media.length > 0 ? media[0].MediaURL : null;

  return (
    <div 
      className="bg-white rounded-2xl shadow-md overflow-hidden mb-4 w-72 hover:shadow-lg transition-shadow cursor-pointer"
      onClick={() => {
        if (property?.ListingKey) {
          onClick(property);
        }
      }}
    >
      {mediaUrl && (
        <img
          src={mediaUrl}
          alt={property.Title || "Property Image"}
          className="w-full h-48 object-cover"
          loading="lazy"
        />
      )}
      <div className="p-4">
        <span className="inline-block bg-green-200 text-green-800 px-3 py-1 rounded-md text-sm mb-2">
          {property.ContractStatus || "Available"}
        </span>
        <GatedPrice price={property.ListPrice} property={property} className="text-lg font-bold text-[#397DCD]" />
        <p className="text-sm text-gray-700">{property.CrossStreet}, {property.CountyOrParish}</p>
        <p className="text-sm text-gray-500">{property.BoardPropertyType || "N/A"}</p>

        <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
          <div className="flex items-center gap-1">
            <FaBed /> {beds} Bed
          </div>
        </div>

        <p className="text-xs text-gray-400 mt-2">ID: {property.ListingKey}</p>
      </div>
    </div>
  );
});

const PropertyList = () => {
  const { hasAccess, openSignup } = useAuth();
  const navigate = useNavigate();

  const handlePropertyClick = (property) => {
    if (!property?.ListingKey) return;
    if (!hasAccess) {
      openSignup(property);
      return;
    }
    navigate(propertyPath(property));
  };
  const [properties, setProperties] = useState([]);
  const [mediaData, setMediaData] = useState({});
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const observer = useRef();

  const fetchProperties = useCallback(async (page) => {
    setLoading(true);
    try {
      // Fetch from first API
      const response1 = await authFetch(`${API_BASE_URL}/api/proxy/Property?$top=10&$skip=${(page - 1) * 10}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      // Fetch from second API
      const response2 = await authFetch(`${API_BASE_URL}/api/proxy2/Property?$top=10&$skip=${(page - 1) * 10}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response1.ok || !response2.ok) {
        throw new Error(`HTTP error! Status: ${response1.status} / ${response2.status}`);
      }

      const data1 = await response1.json();
      const data2 = await response2.json();
      
      // Combine both API responses
      const combinedData = [...(data1.value || []), ...(data2.value || [])];
      
      if (combinedData.length === 0) {
        setHasMore(false);
      } else {
        // Remove duplicates based on ListingKey
        const uniqueProperties = combinedData.reduce((acc, current) => {
          const x = acc.find(item => item.ListingKey === current.ListingKey);
          if (!x) {
            return acc.concat([current]);
          } else {
            return acc;
          }
        }, []);

        setProperties((prev) => [...prev, ...uniqueProperties]);

        // Fetch media for all unique properties
        const mediaPromises = uniqueProperties.map(async (property) => {
          try {
            // Try first API for media
            let mediaResponse = await authFetch(
              `${API_BASE_URL}/api/proxy/Media?$filter=ResourceRecordKey eq '${property.ListingKey}'`,
              {
                method: "GET",
                headers: {
                  "Content-Type": "application/json",
                },
              }
            );

            if (!mediaResponse.ok) {
              // If first API fails, try second API
              mediaResponse = await authFetch(
                `${API_BASE_URL}/api/proxy2/Media?$filter=ResourceRecordKey eq '${property.ListingKey}'`,
                {
                  method: "GET",
                  headers: {
                    "Content-Type": "application/json",
                  },
                }
              );
            }

            if (!mediaResponse.ok) {
              return { [property.ListingKey]: [] }; // Return empty array if both fail
            }

            const mediaData = await mediaResponse.json();
            return { [property.ListingKey]: mediaData.value || [] };
          } catch (error) {
            console.error("Error fetching media for property:", property.ListingKey, error);
            return { [property.ListingKey]: [] };
          }
        });

        const mediaResults = await Promise.all(mediaPromises);
        const mediaMap = mediaResults.reduce((acc, curr) => ({ ...acc, ...curr }), {});
        setMediaData((prev) => ({ ...prev, ...mediaMap }));
      }
    } catch (error) {
      console.error("Error fetching properties or media:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Lazy loading with Intersection Observer
  const lastPropertyRef = useCallback(
    (node) => {
      if (loading) return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setPage((prev) => prev + 1);
        }
      });
      if (node) observer.current.observe(node);
    },
    [loading, hasMore]
  );

  // Fetch data on page change
  useEffect(() => {
    fetchProperties(page);
  }, [page, fetchProperties]);

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold">ON Real Estate Listings</h1>
      <p className="text-gray-500 mb-4">
        Displaying {properties.length} featured properties from multiple sources.
      </p>
      <div className="h-[500px] overflow-y-auto border border-gray-300 p-4 rounded-lg">
        {properties.map((property, index) => {
          if (properties.length === index + 1) {
            return (
              <div ref={lastPropertyRef} key={`${property.ListingKey}-${index}`}>
                <PropertyCard 
                  property={property} 
                  media={mediaData[property.ListingKey] || []} 
                  onClick={handlePropertyClick}
                />
              </div>
            );
          } else {
            return (
              <PropertyCard
                key={`${property.ListingKey}-${index}`}
                property={property}
                media={mediaData[property.ListingKey] || []}
                onClick={handlePropertyClick}
              />
            );
          }
        })}
        {loading && <p className="text-gray-400">Loading more properties...</p>}
        {!hasMore && <p className="text-gray-400">No more properties to load.</p>}
      </div>

      {selectedProperty && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-[9999] mt-0">
          <div className="bg-white p-8 rounded-lg shadow-2xl w-11/12 md:w-2/3 lg:w-1/2 max-h-[90vh] overflow-y-auto relative">
            <button
              className="absolute top-4 right-4 bg-red-600 text-white px-4 py-2 rounded-full text-lg"
              onClick={() => setSelectedProperty(null)}
            >
              &times;
            </button>
            {mediaData[selectedProperty.ListingKey]?.[0]?.MediaURL && (
              <img
                src={mediaData[selectedProperty.ListingKey][0].MediaURL}
                alt="Property"
                className="w-full h-60 object-cover mt-4 rounded-md"
              />
            )}
            <h2 className="text-2xl font-bold my-4 text-gray-900">
              <GatedPrice price={selectedProperty.ListPrice} property={selectedProperty} className="font-semibold text-black" />
            </h2>
            <p className="text-lg text-gray-800 font-semibold flex items-center gap-2">
              <FaMapMarkerAlt className="text-[#397DCD]" />{" "}
              {selectedProperty.City}, {selectedProperty.CountyOrParish}
            </p>

            <div className="grid grid-cols-2 gap-4 text-gray-700 text-lg mt-6">
              <p className="flex items-center gap-2">
                <FaBed /> {listingBedrooms(selectedProperty)} Bed
              </p>
              <p className="flex items-center gap-2">
                <FaBuilding /> {selectedProperty.BoardPropertyType || "N/A"}
              </p>
              <p className="flex items-center gap-2">
                <FaMapMarkerAlt /> {selectedProperty.CityRegion || "N/A"}
              </p>
              <p className="flex items-center gap-2">
                <FaGlobe /> {selectedProperty.Country || "N/A"}
              </p>
              <p className="flex items-center gap-2">
                <FaMapSigns /> {selectedProperty.CrossStreet || "N/A"}
              </p>
              <p className="flex items-center gap-2">
                <FaBriefcase /> {selectedProperty.ListOfficeName || "N/A"}
              </p>
              <p className="flex items-center gap-2">
                <FaRulerCombined /> {selectedProperty.LotDepth || "N/A"}
              </p>
              <p className="flex items-center gap-2">
                <FaRulerVertical /> {selectedProperty.LotWidth || "N/A"}
              </p>
              <p className="flex items-center gap-2">
                <FaClipboardList /> {selectedProperty.PropertyType || "N/A"}
              </p>
              <p className="flex items-center gap-2">
                <FaMapPin /> {selectedProperty.UnparsedAddress || "N/A"}
              </p>
              <p className="flex items-center gap-2">
                <FaTag /> {selectedProperty.TransactionType || "N/A"}
              </p>
              <p className="flex items-center gap-2">
                <FaMoneyBillWave /> {selectedProperty.TaxAnnualAmount || "N/A"}
              </p>
            </div>

            <iframe
              className="w-full h-60 mt-4 rounded-md"
              src={`https://www.google.com/maps?q=${encodeURIComponent(
                selectedProperty.UnparsedAddress || ""
              )}&output=embed`}
              allowFullScreen
              loading="lazy"
            ></iframe>
            <InterestedButton property={selectedProperty} />
            <MortgageCalculator amount={selectedProperty?.ListPrice} />
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertyList;