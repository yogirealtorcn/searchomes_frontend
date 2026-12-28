import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDealFilters } from "../hooks/useAutoFilters";
import { usePromptSignupAfterSearch } from "../hooks/usePromptSignupOnSearch";
import { API_BASE_URL } from "../config";
import { authFetch } from "../utils/authFetch";
import { useAuth } from "../context/AuthContext";
import { trackPropertyClick } from "../utils/trackEvent";
import DealListingsLayout from "../components/properties/DealListingsLayout";

const LIMIT = 25;

const publicLine = (property) =>
  [property.area, property.city].filter(Boolean).join(", ") || property.title || "";

const isCommercialType = (propertyType) =>
  /office|commercial/i.test(String(propertyType || ""));

const OffMarket = () => {
  const navigate = useNavigate();
  const { hasAccess } = useAuth();
  usePromptSignupAfterSearch();
  const {
    searchParams,
    setSearchParams,
    propertyType,
    status,
    minPrice,
    maxPrice,
    priceRange,
    setPropertyType,
    setStatus,
    handlePriceChange,
    hasCustomFilters,
    resetFilters,
  } = useDealFilters(hasAccess);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const city = searchParams.get("city") || searchParams.get("location") || "";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await authFetch(`${API_BASE_URL}/api/off-market`);
        const data = await res.json();
        if (!res.ok || !data?.success) {
          throw new Error(data?.message || "Unable to load listings");
        }
        if (!cancelled) setProperties(data.properties || []);
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Unable to load listings");
          setProperties([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hasAccess, reloadKey]);

  const filtered = useMemo(() => {
    const cityQuery = city.trim().toLowerCase();
    const min = minPrice === "" ? null : Number(minPrice);
    const max = maxPrice === "" ? null : Number(maxPrice);

    return properties.filter((property) => {
      const haystack = [property.area, property.city, property.title]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (cityQuery && !haystack.includes(cityQuery)) return false;
      if (propertyType === "Residential" && isCommercialType(property.propertyType)) {
        return false;
      }
      if (propertyType === "Commercial" && !isCommercialType(property.propertyType)) {
        return false;
      }
      if (status === "Sold" || status === "Terminated") {
        const availability = String(property.availability || "").toLowerCase();
        if (!availability.includes(status.toLowerCase())) return false;
      }
      if (
        hasAccess &&
        min != null &&
        Number.isFinite(min) &&
        property.price != null &&
        property.price < min
      ) {
        return false;
      }
      if (
        hasAccess &&
        max != null &&
        Number.isFinite(max) &&
        property.price != null &&
        property.price > max
      ) {
        return false;
      }
      return true;
    });
  }, [
    properties,
    city,
    minPrice,
    maxPrice,
    propertyType,
    status,
    hasAccess,
  ]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));
  const pageRows = filtered.slice((page - 1) * LIMIT, page * LIMIT);

  const listings = pageRows.map((property) => ({
    ListingKey: property.id,
    ListPrice: property.price,
    City: property.city || property.area || "",
    UnparsedAddress: publicLine(property),
    publicAddress: publicLine(property),
    BedroomsTotal: property.beds,
    BathroomsTotalInteger: property.baths,
    LivingArea: property.sqft || property.LivingArea || null,
    MediaURL: property.imageUrl || "",
    thumbnailUrl: property.imageUrl || "",
    createdAt: property.createdAt,
    updatedAt: property.updatedAt,
    listingAccess: property.listingAccess,
    classificationCategory: "off_market",
    classificationLabel: "Off-Market",
  }));

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage <= 1) next.delete("page");
    else next.set("page", String(nextPage));
    setSearchParams(next);
  };

  const handleCardClick = (property) => {
    if (!property?.ListingKey) return;
    trackPropertyClick(property, { gated: !hasAccess, category: "off_market" });
    navigate(`/off-market/${property.ListingKey}`);
  };

  return (
    <DealListingsLayout
      count={total}
      location={city}
      listingLabel="Off-Market Homes"
      listingLabelSingular="Off-Market Home"
      dealCategory="off_market"
      showDealFilter={false}
      propertyType={propertyType}
      status={status}
      priceRange={priceRange}
      onPropertyTypeChange={setPropertyType}
      onStatusChange={setStatus}
      onPriceChange={handlePriceChange}
      listings={listings}
      loading={loading}
      error={error}
      page={page}
      hasMore={page < totalPages}
      onPrev={() => goToPage(Math.max(page - 1, 1))}
      onNext={() => goToPage(page + 1)}
      onCardClick={handleCardClick}
      onRetry={() => setReloadKey((key) => key + 1)}
      onReset={resetFilters}
      hasCustomFilters={hasCustomFilters && properties.length > 0}
      emptyTitle={properties.length ? "No matching off-market homes" : "No off-market homes available"}
      emptyMessage={
        properties.length
          ? "Try a different area or clear your filters."
          : "New private listings will appear here when they are published."
      }
      emptyAction={{ label: "Browse homes for sale", to: "/sale/all" }}
    />
  );
};

export default OffMarket;
