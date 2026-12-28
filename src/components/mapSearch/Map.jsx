import { propertyPath } from "../../utils/propertyUrl";
import React, { useState, useEffect, useMemo } from "react";
import { Map, Marker, Popup } from "@vis.gl/react-maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import Supercluster from "supercluster";
import { useMapFilter } from "../../context/MapFilterContext";
import { API_BASE_URL } from "../../config";
import { authFetch } from "../../utils/authFetch";
import GatedPrice from "../gated/GatedPrice";
import GatedAddress from "../gated/GatedAddress";
import { useAuth } from "../../context/AuthContext";

const MAP_STYLE = "https://demotiles.maplibre.org/style.json";

const MapSec = () => {
  const { hasAccess } = useAuth();
  const {
    salesLeaseFilter,
    propertyType,
    minPrice,
    maxPrice,
    listingDateFilter,
  } = useMapFilter();

  const [viewState, setViewState] = useState({
    longitude: -79.3832, // Default to Toronto coordinates
    latitude: 43.6532,
    zoom: 10,
  });

  const [properties, setProperties] = useState([]); // Store fetched properties
  const [selectedProperty, setSelectedProperty] = useState(null); // Track clicked property
  const [clusters, setClusters] = useState([]);
  const [supercluster, setSupercluster] = useState(null);

  // 🔹 Fetch property data from the API
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const response = await authFetch(`${API_BASE_URL}/api/proxy/Property?$top=100`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();
        setProperties(data.value);
      } catch (error) {
        console.error("Error fetching properties:", error);
      }
    };

    fetchProperties();
  }, [hasAccess]);

  // 🔹 Filter properties based on user selections
  const filteredProperties = useMemo(() => {
    return properties.filter((property) => {
      const listingTimestamp = new Date(property.ListingContractDate).getTime() || 0;
      const currentTimestamp = Date.now();

      const listingFilters = {
        "Last 1 days": 1 * 24 * 60 * 60 * 1000,
        "Last 3 days": 3 * 24 * 60 * 60 * 1000,
        "Last 7 days": 7 * 24 * 60 * 60 * 1000,
        "Last 30 days": 30 * 24 * 60 * 60 * 1000,
        "Last 90 days": 90 * 24 * 60 * 60 * 1000,
        "More than 15 days": 15 * 24 * 60 * 60 * 1000,
        "More than 30 days": 30 * 24 * 60 * 60 * 1000,
        "More than 60 days": 60 * 24 * 60 * 60 * 1000,
        "More than 90 days": 90 * 24 * 60 * 60 * 1000,
      };

      let isWithinDateRange = true;
      if (listingDateFilter !== "Listing date - All") {
        const dateThreshold = listingFilters[listingDateFilter];

        if (listingDateFilter.startsWith("More than")) {
          isWithinDateRange =
            listingTimestamp <= currentTimestamp - dateThreshold;
        } else {
          isWithinDateRange =
            listingTimestamp >= currentTimestamp - dateThreshold;
        }
      }

      const priceOk =
        !hasAccess ||
        property.ListPrice == null ||
        (property.ListPrice >= minPrice && property.ListPrice <= maxPrice);

      return (
        property.TransactionType.trim().toLowerCase() ===
          salesLeaseFilter.trim().toLowerCase() &&
        (propertyType.length === 0 ||
          propertyType.includes(property.PropertyType.trim())) &&
        isWithinDateRange &&
        priceOk
      );
    });
  }, [
    properties,
    salesLeaseFilter,
    propertyType,
    minPrice,
    maxPrice,
    listingDateFilter,
    hasAccess,
  ]);

  // 🔹 Create Supercluster instance
  useEffect(() => {
    if (!filteredProperties.length) return; // Prevent empty clusters

    const index = new Supercluster({
      radius: 60,
      maxZoom: 16,
    });

    // Ensure properties have valid coordinates
    const features = filteredProperties
      .filter((property) => property.Longitude && property.Latitude) // Filter out properties without coordinates
      .map((property) => ({
        type: "Feature",
        properties: { cluster: false, ...property },
        geometry: {
          type: "Point",
          coordinates: [parseFloat(property.Longitude), parseFloat(property.Latitude)],
        },
      }));

    index.load(features);
    setSupercluster(index);
  }, [filteredProperties]);

  // 🔹 Get clusters from Supercluster
  useEffect(() => {
    if (!supercluster) return;

    const bbox = [
      viewState.longitude - 5,
      viewState.latitude - 5,
      viewState.longitude + 5,
      viewState.latitude + 5,
    ];
    const clusters = supercluster.getClusters(bbox, Math.floor(viewState.zoom));
    setClusters(clusters);
  }, [viewState, supercluster]);

  return (
    <Map
      {...viewState}
      onMove={(evt) => setViewState(evt.viewState)}
      mapStyle={MAP_STYLE}
      style={{ width: "100%", height: 600 }}
    >
      {/* Render Clusters & Markers */}
      {clusters.map((cluster) => {
        const [longitude, latitude] = cluster.geometry.coordinates;
        const {
          cluster: isCluster,
          point_count: pointCount,
          ListPrice,
          PropertyType,
          ListingKey,
        } = cluster.properties;

        return (
          <Marker
            key={ListingKey}
            longitude={longitude}
            latitude={latitude}
            anchor="bottom"
          >
            {isCluster ? (
              // 🔴 Cluster Marker
              <div
                className="w-10 h-10 bg-[#397DCD] text-white flex justify-center items-center rounded-full shadow-md cursor-pointer"
                onClick={() => {
                  const zoom = Math.min(
                    supercluster.getClusterExpansionZoom(cluster.id),
                    16
                  );
                  setViewState((prev) => ({
                    ...prev,
                    longitude,
                    latitude,
                    zoom,
                  }));
                }}
              >
                {pointCount}
              </div>
            ) : (
              // 🏠 Property Price Marker
              <div
                className={`px-2 py-1 rounded-lg text-white font-bold shadow-md ${
                  PropertyType === "Detached" ? "bg-green-600" : "bg-blue-600"
                }`}
                onClick={() => {
                  if (!hasAccess) return;
                  const key = cluster.properties?.ListingKey;
                  if (key) {
                    window.location.href = propertyPath({
                        ...cluster.properties,
                        ListingKey: key,
                      });
                    return;
                  }
                  setSelectedProperty(cluster.properties);
                }}
              >
                {hasAccess && ListPrice
                  ? `$${(ListPrice / 1000000).toFixed(1)}M`
                  : "••••"}
              </div>
            )}
          </Marker>
        );
      })}

      {/* Property Details Popup */}
      {selectedProperty && (
        <Popup
          longitude={selectedProperty.Longitude}
          latitude={selectedProperty.Latitude}
          onClose={() => setSelectedProperty(null)}
          anchor="bottom"
        >
          <div className="p-2">
            <GatedAddress
              address={selectedProperty.UnparsedAddress}
              publicAddress={selectedProperty.publicAddress}
              className="font-bold"
            />
            <GatedPrice
              price={selectedProperty.ListPrice}
              className="text-base font-semibold"
            />
            <p>Type: {selectedProperty.PropertyType}</p>
            <p>Status: {selectedProperty.ContractStatus}</p>
          </div>
        </Popup>
      )}
    </Map>
  );
};

export default MapSec;