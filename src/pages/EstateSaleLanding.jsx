import { propertyPath } from "../utils/propertyUrl";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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
import {
  mapInventoryListing,
} from "../components/home/PropertyDealsSection";
import DealLandingView, { FEATURED_LIMIT } from "../components/properties/DealLandingView";
import { buildDealListingPath } from "../utils/dealListingQuery";
import { useLandingFilters } from "../hooks/useAutoFilters";
import { markSearchSignup } from "../hooks/usePromptSignupOnSearch";
import heroImage from "../assets/estate-landing/estate-street.webp";
import roomPanorama from "../assets/estate-landing/estate-living-room.webp";

const LISTING_PATH = "/estate-sales/all";
const ESTATE_SECTION = {
  key: "estate",
  label: "Estate Sale",
};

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

const resultsPath = (query, filters = {}) =>
  buildDealListingPath(LISTING_PATH, { location: query, ...filters });

const content = {
  key: "estate",
  label: "Estate Sales",
  heroImage,
  region: "Toronto & the GTA",
  title: "Estate Sale",
  tagline: "Explore properties with history, character and potential.",
  searchLabel: "City, neighbourhood or MLS number",
  placeholder: "City, area or MLS #",
  countLabel: "Active listings",
  singleLabel: "Active listing",
  featuredHeading: "Featured estate sale homes",
  emptyMessage: "No estate sale listings are available right now.",
  introHeading: "What is an estate sale?",
  intro: "When a homeowner passes away, their home may be sold as part of their estate. In real estate, an estate sale refers to the sale of the home itself.",
  interior: roomPanorama,
  interiorAlt: "Warm living room with natural light, wood floors, and comfortable furniture",
  secondHeading: "Who handles the sale?",
  second: "An executor or estate trustee usually sells the home on behalf of the estate.",
  ctaTitle: "Estate sale homes in the GTA",
  ctaLabel: "View estate listings",
};

const EstateSaleLanding = () => {
  const navigate = useNavigate();
  const { hasAccess, openSignup, loading: authLoading } = useAuth();
  const [query, setQuery] = useState("");
  const { propertyType, status, debouncedPriceRange, filters } = useLandingFilters();
  const [listings, setListings] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [listingsError, setListingsError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const listingFilters = {
    propertyType,
    status,
    minPrice: debouncedPriceRange.min,
    maxPrice: debouncedPriceRange.max,
    hasAccess,
  };

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Estate Sale Homes in Ontario | SearchHomes";
    const metas = [
      upsertMeta('meta[name="description"]', {
        name: "description",
        content:
          "Explore estate sale homes in Toronto and the GTA. Search by city, neighbourhood, or MLS number.",
      }),
      upsertMeta('meta[property="og:title"]', {
        property: "og:title",
        content: "Estate Sale Homes in Ontario | SearchHomes",
      }),
      upsertMeta('meta[property="og:description"]', {
        property: "og:description",
        content:
          "Explore properties with history, character and potential across Toronto and the GTA.",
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
      landing: "estate",
      search: window.location.search || "",
      ...campaign,
    });
    trackAnalyticsEvent("estate_landing_view", {
      path: window.location.pathname,
      ...campaign,
    });

    return () => {
      document.title = previousTitle;
      metas.forEach(restoreMeta);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setStatsLoading(true);
      try {
        const res = await authFetch(
          `${API_BASE_URL}/api/listings/stats?category=estate`
        );
        const data = await res.json();
        if (!cancelled) {
          setStats(res.ok && data?.success ? data.stats : null);
        }
      } catch {
        if (!cancelled) setStats(null);
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (authLoading) return undefined;
    let cancelled = false;
    (async () => {
      setListingsLoading(true);
      setListingsError(false);
      try {
        const params = new URLSearchParams({
          category: "estate",
          page: "1",
          limit: String(FEATURED_LIMIT),
          sort: "newest",
          verify: "0",
        });
        if (propertyType && propertyType !== "All") {
          params.set("propertyType", propertyType);
        }
        if (status && status !== "All") params.set("status", status);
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
              ? (data.listings || [])
                  .slice(0, FEATURED_LIMIT)
                  .map((listing) => mapInventoryListing(listing, ESTATE_SECTION))
              : []
          );
        }
      } catch {
        if (!cancelled) {
          setListings([]);
          setListingsError(true);
        }
      } finally {
        if (!cancelled) setListingsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    authLoading,
    hasAccess,
    propertyType,
    status,
    debouncedPriceRange.min,
    debouncedPriceRange.max,
    reloadKey,
  ]);

  const cards = useMemo(() => listings, [listings]);

  const startSearch = (event) => {
    event.preventDefault();
    const location = query.trim();
    const path = resultsPath(location, listingFilters);
    const campaign = rememberCampaignParams();
    trackSearch(location || "All estate listings", {
      source: "hero_search",
      category: "estate",
      pendingPath: path,
      landing: "estate",
      ...campaign,
    });
    trackEvent("cta_click", {
      source: "hero_search",
      location: location || "All estate listings",
      path,
      landing: "estate",
      ...campaign,
    });
    trackAnalyticsEvent("estate_search_submit", {
      source: "hero_search",
      location: location || "All estate listings",
      ...campaign,
    });
    if (!hasAccess) markSearchSignup();
    navigate(path);
  };

  const handleCardClick = (property) => {
    trackPropertyClick(property, {
      gated: !hasAccess,
      category: "estate",
      landing: "estate",
    });
    if (!hasAccess) {
      openSignup(property);
      return;
    }
    navigate(propertyPath(property));
  };

  const trackListingsCta = (source) => {
    const campaign = rememberCampaignParams();
    trackEvent("cta_click", {
      source,
      landing: "estate",
      path: LISTING_PATH,
      ...campaign,
    });
    trackAnalyticsEvent("estate_cta_click", {
      source,
      ...campaign,
    });
  };

  return (
    <DealLandingView
      filters={filters}
      content={content}
      query={query}
      setQuery={setQuery}
      startSearch={startSearch}
      stats={stats}
      statsLoading={statsLoading}
      cards={cards}
      listingsLoading={listingsLoading}
      listingsError={listingsError}
      onRetryListings={() => setReloadKey((key) => key + 1)}
      handleCardClick={handleCardClick}
      trackListingsCta={trackListingsCta}
      listingPath={LISTING_PATH}
      featuredPath={resultsPath("", listingFilters)}
    />
  );
};

export default EstateSaleLanding;
