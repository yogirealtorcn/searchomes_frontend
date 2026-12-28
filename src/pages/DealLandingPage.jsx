import { propertyPath } from "../utils/propertyUrl";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../config";
import { authFetch } from "../utils/authFetch";
import { useAuth } from "../context/AuthContext";
import {
  rememberCampaignParams,
  trackEvent,
  trackPropertyClick,
  trackSearch,
} from "../utils/trackEvent";
import { trackAnalyticsEvent } from "../analytics/track";
import { markSearchSignup } from "../hooks/usePromptSignupOnSearch";
import { buildDealListingPath } from "../utils/dealListingQuery";
import powerOfSaleImage from "../assets/property-deals/power-of-sale.jpg";
import PowerOfSaleGuide from "../components/properties/PowerOfSaleGuide";
import DealLandingView, { FEATURED_LIMIT } from "../components/properties/DealLandingView";
import { mapOffMarketListing, mapInventoryListing } from "../components/home/PropertyDealsSection";
import offMarketInterior from "../assets/estate-landing/interior-living-room.webp";
import offMarketImage from "../assets/property-deals/off-market.jpg";


const POPULAR_LOCATIONS = ["Brampton", "Mississauga", "Toronto", "Oakville"];
const CATEGORY_CONFIG = {
  power_of_sale: {
    key: "power_of_sale",
    label: "Power of Sale",
    region: "Ontario real estate",
    title: "Power of Sale",
    tagline: "Find homes being sold by lenders across Ontario.",
    searchLabel: "Search by city or neighbourhood",
    placeholder: "City or area",
    countLabel: "Active listings",
    singleLabel: "Active listing",
    featuredHeading: "Featured power of sale homes",
    emptyMessage: "No power of sale homes found here. Try another city or select All Ontario.",
    ctaTitle: "Power of sale homes in Ontario",
    ctaLabel: "View all listings",
    pageTitle: "Power of Sale Homes in Ontario | Searchomes",
    pageDescription: "Find power of sale homes in Ontario, compare listings by city and learn what to check before making an offer.",
    listingPath: "/power-of-sale/all",
    heroImage: powerOfSaleImage,
    analyticsPrefix: "pos",
  },
  off_market: {
    key: "off_market",
    badge: "Off-Market",
    region: "Ontario real estate",
    title: "Off-Market",
    tagline: "Discover homes shared privately by Ontario sellers.",
    searchLabel: "Search by city or area",
    placeholder: "City or area",
    countLabel: "Private listings",
    singleLabel: "Private listing",
    featuredHeading: "Featured off-market homes",
    emptyMessage: "No off-market homes are available here right now.",
    introHeading: "What is an off-market home?",
    intro: "An off-market home is offered for sale without a public MLS listing. The owner shares it with buyers privately, often through a real estate agent.",
    interior: offMarketInterior,
    interiorAlt: "Sunlit living room with arched windows and exposed beams",
    secondHeading: "Why sell privately?",
    second: "A private sale lets owners choose who sees their home, when to share the address and how to arrange viewings.",
    ctaTitle: "Off-market homes in Ontario",
    ctaLabel: "View off-market listings",
    pageTitle: "Off-Market Homes in Ontario | SearchHomes",
    pageDescription:
      "Discover off-market homes in Ontario. Search by city and explore opportunities that fit your budget.",
    listingPath: "/off-market/all",
    heroImage: offMarketImage,
    analyticsPrefix: "off_market",
  },
};

const resultsPath = (listingPath, location, filters = {}) =>
  buildDealListingPath(listingPath, { location, ...filters });

const upsertMeta = (selector, attributes) => {
  let node = document.head.querySelector(selector);
  const created = !node;
  if (!node) {
    node = document.createElement("meta");
    document.head.appendChild(node);
  }
  const previous = {};
  Object.entries(attributes).forEach(([key, value]) => {
    previous[key] = node.getAttribute(key);
    node.setAttribute(key, value);
  });
  return { node, created, previous };
};

const restoreMeta = ({ node, created, previous }) => {
  if (!node) return;
  if (created) {
    node.remove();
    return;
  }
  Object.entries(previous).forEach(([key, value]) => {
    if (value == null) node.removeAttribute(key);
    else node.setAttribute(key, value);
  });
};

const DealLandingPage = ({ category }) => {
  const config = CATEGORY_CONFIG[category];
  const navigate = useNavigate();
  const { hasAccess, openSignup, loading: authLoading } = useAuth();
  const [heroQuery, setHeroQuery] = useState("");
  const featuredLocation = "All Ontario";
  const propertyType = "Residential";
  const status = "Active";
  const priceRange = { min: "", max: "" };
  const debouncedPriceRange = priceRange;
  const [listings, setListings] = useState([]);
  const [privateStats, setPrivateStats] = useState(null);
  const [powerStats, setPowerStats] = useState(null);
  const [powerStatsLoading, setPowerStatsLoading] = useState(category === "power_of_sale");
  const [loading, setLoading] = useState(true);
  const [listingsError, setListingsError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const listingFilters = {
    propertyType,
    status,
    minPrice: debouncedPriceRange.min,
    maxPrice: debouncedPriceRange.max,
    hasAccess,
  };

  useEffect(() => {
    if (!config) return undefined;
    const previousTitle = document.title;
    document.title = config.pageTitle;
    const metas = [
      upsertMeta('meta[name="description"]', {
        name: "description",
        content: config.pageDescription,
      }),
      upsertMeta('meta[property="og:title"]', {
        property: "og:title",
        content: config.pageTitle,
      }),
      upsertMeta('meta[property="og:description"]', {
        property: "og:description",
        content: config.pageDescription,
      }),
      upsertMeta('meta[property="og:type"]', {
        property: "og:type",
        content: "website",
      }),
      upsertMeta('meta[property="og:url"]', {
        property: "og:url",
        content: window.location.href,
      }),
    ];
    const campaign = rememberCampaignParams();
    trackEvent("page_view", {
      path: window.location.pathname,
      landing: config.key,
      search: window.location.search || "",
      ...campaign,
    });
    trackAnalyticsEvent(`${config.analyticsPrefix}_landing_view`, {
      path: window.location.pathname,
      ...campaign,
    });

    return () => {
      document.title = previousTitle;
      metas.forEach(restoreMeta);
    };
  }, [config]);

  useEffect(() => {
    if (config?.key !== "power_of_sale") return undefined;
    let cancelled = false;
    (async () => {
      setPowerStatsLoading(true);
      try {
        const res = await authFetch(
          `${API_BASE_URL}/api/listings/stats?category=power_of_sale`
        );
        const data = await res.json();
        if (!cancelled) {
          setPowerStats(res.ok && data?.success ? data.stats : null);
        }
      } catch {
        if (!cancelled) setPowerStats(null);
      } finally {
        if (!cancelled) setPowerStatsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [config]);

  useEffect(() => {
    if (!config || authLoading) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setListingsError(false);
      try {
        if (config.key === "off_market") {
          const res = await authFetch(`${API_BASE_URL}/api/off-market`);
          const data = await res.json();
          const rows = res.ok && data?.success ? data.properties || [] : [];
          const location = featuredLocation === "All Ontario" ? "" : featuredLocation;
          const min = hasAccess && debouncedPriceRange.min !== "" ? Number(debouncedPriceRange.min) : null;
          const max = hasAccess && debouncedPriceRange.max !== "" ? Number(debouncedPriceRange.max) : null;
          const isCommercialType = (value) => /office|commercial/i.test(String(value || ""));
          const filtered = rows.filter((property) => {
            if (location) {
              const haystack = [property.area, property.city, property.title]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
              if (!haystack.includes(location.toLowerCase())) return false;
            }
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
            if (min != null && Number.isFinite(min) && property.price != null && property.price < min) {
              return false;
            }
            if (max != null && Number.isFinite(max) && property.price != null && property.price > max) {
              return false;
            }
            return true;
          });
          if (!cancelled) {
            setListingsError(!(res.ok && data?.success));
            const areas = new Set(rows.map(row => (row.area || row.city)?.trim().toLowerCase()).filter(Boolean));
            setPrivateStats(res.ok && data?.success ? {
              activeListings: rows.length,
              areasCovered: areas.size,
            } : null);
            setListings(filtered.slice(0, FEATURED_LIMIT).map(mapOffMarketListing));
          }
        } else {
          const params = new URLSearchParams({
            category: config.key,
            page: "1",
            limit: String(FEATURED_LIMIT),
            sort: "newest",
            verify: "0",
          });
          if (propertyType && propertyType !== "All") {
            params.set("propertyType", propertyType);
          }
          if (status && status !== "All") params.set("status", status);
          if (featuredLocation && featuredLocation !== "All Ontario") {
            params.set("location", featuredLocation);
          }
          if (hasAccess && debouncedPriceRange.min) {
            params.set("minPrice", debouncedPriceRange.min);
          }
          if (hasAccess && debouncedPriceRange.max) {
            params.set("maxPrice", debouncedPriceRange.max);
          }
          const res = await authFetch(`${API_BASE_URL}/api/listings?${params}`);
          const data = await res.json();
          if (!cancelled) {
            setListingsError(!(res.ok && data?.success));
            setListings(
              res.ok && data?.success
                ? (data.listings || []).map(row => mapInventoryListing(row, config))
                : []
            );
          }
        }
      } catch {
        if (!cancelled) {
          setPrivateStats(null);
          setListings([]);
          setListingsError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    config,
    featuredLocation,
    hasAccess,
    authLoading,
    propertyType,
    status,
    debouncedPriceRange.min,
    debouncedPriceRange.max,
    reloadKey,
  ]);

  const cards = useMemo(() => listings, [listings]);

  if (!config) {
    return <p className="p-8 text-center text-gray-600">Unknown category.</p>;
  }

  const startSearch = (rawLocation, source) => {
    const location = String(rawLocation || "").trim();
    const path = resultsPath(config.listingPath, location, listingFilters);
    const campaign = rememberCampaignParams();
    trackSearch(location || "All Ontario", {
      source,
      category: config.key,
      pendingPath: path,
      landing: config.key,
      ...campaign,
    });
    trackEvent("cta_click", {
      source,
      location: location || "All Ontario",
      path,
      landing: config.key,
      ...campaign,
    });
    trackAnalyticsEvent(`${config.analyticsPrefix}_search_submit`, {
      source,
      location: location || "All Ontario",
      ...campaign,
    });

    if (!hasAccess) markSearchSignup();
    navigate(path);
  };

  const handleCardClick = (property) => {
    trackPropertyClick(property, {
      gated: !hasAccess,
      category: config.key,
      landing: config.key,
    });
    if (config.key === "off_market") {
      navigate(`/off-market/${property.ListingKey}`);
      return;
    }
    if (!hasAccess) {
      openSignup(property);
      return;
    }
    navigate(propertyPath(property));
  };

  const isPowerOfSale = config.key === "power_of_sale";
  return (
    <DealLandingView
      content={config}
      query={heroQuery}
      setQuery={setHeroQuery}
      startSearch={(event) => {
        event.preventDefault();
        startSearch(heroQuery, "hero_search");
      }}
      stats={isPowerOfSale ? powerStats : privateStats}
      statsLoading={isPowerOfSale ? powerStatsLoading : loading && !privateStats}
      cards={cards}
      listingsLoading={loading}
      listingsError={listingsError}
      onRetryListings={() => setReloadKey((key) => key + 1)}
      handleCardClick={handleCardClick}
      listingPath={config.listingPath}
      featuredPath={resultsPath(config.listingPath, featuredLocation, listingFilters)}
      trackListingsCta={(source) => {
        const campaign = rememberCampaignParams();
        trackEvent("cta_click", { source, location: featuredLocation, landing: config.key, ...campaign });
        trackAnalyticsEvent(`${config.analyticsPrefix}_cta_click`, { source, ...campaign });
      }}
      onFinalSearch={isPowerOfSale ? () => startSearch("", "final_cta") : undefined}
      guide={isPowerOfSale ? <PowerOfSaleGuide /> : null}
      popularLocations={isPowerOfSale ? POPULAR_LOCATIONS : null}
    />
  );
};

export default DealLandingPage;
