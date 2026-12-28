import { propertyPath } from "../../utils/propertyUrl";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../config";
import { authFetch } from "../../utils/authFetch";
import { useAuth } from "../../context/AuthContext";
import { trackPropertyClick } from "../../utils/trackEvent";
import { useDealFilters } from "../../hooks/useAutoFilters";
import { usePromptSignupAfterSearch } from "../../hooks/usePromptSignupOnSearch";
import DealListingsLayout from "./DealListingsLayout";

const CATEGORY_META = {
  power_of_sale: {
    listingLabel: "Power of Sale Homes",
    listingLabelSingular: "Power of Sale Home",
    label: "Power of Sale",
  },
  estate: {
    listingLabel: "Estate Sale Homes",
    listingLabelSingular: "Estate Sale Home",
    label: "Estate Sale",
  },
};

const ClassificationListingsPage = ({ category }) => {
  const meta = CATEGORY_META[category];
  const navigate = useNavigate();
  const { hasAccess, openSignup, loading: authLoading } = useAuth();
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

  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [media, setMedia] = useState({});
  const [mediaPending, setMediaPending] = useState(false);

  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const city = searchParams.get("city") || searchParams.get("location") || "";

  const limit = 25;
  const latestRequest = useRef(0);

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    p.set("category", category);
    p.set("page", String(page));
    p.set("limit", String(limit));
    p.set("sort", "newest");
    if (city) p.set("city", city);
    if (hasAccess && minPrice) p.set("minPrice", minPrice);
    if (hasAccess && maxPrice) p.set("maxPrice", maxPrice);
    if (propertyType && propertyType !== "All") {
      p.set("propertyType", propertyType);
    }
    if (status && status !== "All") p.set("status", status);
    return p.toString();
  }, [
    category,
    page,
    city,
    minPrice,
    maxPrice,
    propertyType,
    status,
    hasAccess,
    authLoading,
  ]);

  const fetchListings = useCallback(async () => {
    if (authLoading) return;
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError("");
    try {
      const res = await authFetch(`${API_BASE_URL}/api/listings?${queryString}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (requestId !== latestRequest.current) return;
      if (!data.success) throw new Error(data.message || "Search failed");
      const rows = (data.listings || []).map((listing) => ({
        ...listing,
        ListingKey: listing.ListingKey || listing.listingKey,
        ListPrice: listing.ListPrice ?? listing.listPrice ?? null,
        City: listing.City || listing.city || "",
        UnparsedAddress: listing.UnparsedAddress || listing.publicAddress || "",
        publicAddress: listing.publicAddress || listing.UnparsedAddress || "",
        MediaURL: listing.MediaURL || listing.thumbnailUrl || "",
        classificationCategory: category,
        classificationLabel: meta?.label,
      }));
      setListings(rows);
      setTotal(data.total || 0);
      setMedia((prev) => {
        const next = { ...prev };
        for (const row of rows) {
          if (row.MediaURL && !next[row.ListingKey]) {
            next[row.ListingKey] = row.MediaURL;
          }
        }
        return next;
      });
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err.message || "Unable to load listings");
      setListings([]);
      setTotal(0);
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [queryString, category, meta?.label, authLoading]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  useEffect(() => {
    setMediaPending(true);
    Promise.allSettled(listings.map(async (listing) => {
      if (media[listing.ListingKey] || listing.MediaURL) return;
      try {
        const res = await authFetch(
          `${API_BASE_URL}/api/proxy/Media?$filter=ResourceRecordKey eq '${listing.ListingKey}'&$top=1`
        );
        if (!res.ok) return;
        const data = await res.json();
        const url = data?.value?.[0]?.MediaURL;
        if (url) {
          setMedia((prev) => ({ ...prev, [listing.ListingKey]: url }));
        }
      } catch {
        /* ignore */
      }
    })).then(() => setMediaPending(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listings]);

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage <= 1) next.delete("page");
    else next.set("page", String(nextPage));
    setSearchParams(next);
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const handleCardClick = (property) => {
    if (!property?.ListingKey) return;
    trackPropertyClick(property, { gated: !hasAccess, category });
    if (!hasAccess) {
      openSignup(property);
      return;
    }
    navigate(propertyPath(property));
  };

  if (!meta) {
    return <p className="p-8 text-center text-gray-600">Unknown category.</p>;
  }

  return (
    <DealListingsLayout
      count={total}
      location={city}
      listingLabel={meta.listingLabel}
      listingLabelSingular={meta.listingLabelSingular}
      dealCategory={category}
      propertyType={propertyType}
      status={status}
      priceRange={priceRange}
      onPropertyTypeChange={setPropertyType}
      onStatusChange={setStatus}
      onPriceChange={handlePriceChange}
      listings={listings}
      media={media}
      loading={loading}
      error={error}
      page={page}
      hasMore={page < totalPages}
      onPrev={() => goToPage(Math.max(page - 1, 1))}
      onNext={() => goToPage(page + 1)}
      onCardClick={handleCardClick}
      onRetry={fetchListings}
      onReset={resetFilters}
      hasCustomFilters={hasCustomFilters}
      mediaPending={mediaPending}
      emptyTitle={hasCustomFilters ? `No matching ${meta.label} homes` : `No ${meta.label} homes available`}
      emptyMessage={
        hasCustomFilters
          ? "Try a different location or clear your filters."
          : "Check back soon for new listings."
      }
      emptyAction={{ label: "Browse homes for sale", to: "/sale/all" }}
    />
  );
};

export default ClassificationListingsPage;
