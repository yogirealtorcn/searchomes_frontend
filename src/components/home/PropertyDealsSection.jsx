import { propertyPath } from "../../utils/propertyUrl";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../../config";
import { authFetch } from "../../utils/authFetch";
import { useAuth } from "../../context/AuthContext";
import { trackPropertyClick } from "../../utils/trackEvent";
import PropertyCard from "../properties/abra/PropertyCard";
import DealListingCard from "./DealListingCard";
import DealListingSection from "./DealListingSection";

const HOMEPAGE_LISTING_LIMIT = 5;

const EMPTY_SECTIONS = {
  power_of_sale: [],
  estate: [],
  off_market: [],
};

const SECTIONS = [
  {
    key: "power_of_sale",
    title: "Power of Sale",
    description: "Explore power of sale properties across Canada.",
    path: "/power-of-sale/all",
    label: "Power of Sale",
    band: "bg-[#f3f4f6]",
  },
  {
    key: "estate",
    title: "Estate Sales",
    description: "Discover homes being sold by an estate.",
    path: "/estate-sales/all",
    label: "Estate Sale",
    band: "bg-white",
  },
  {
    key: "off_market",
    title: "Off-Market Homes",
    description: "Explore properties outside public listing portals.",
    path: "/off-market/all",
    label: "Off-Market",
    band: "bg-[#f3f4f6]",
  },
];

const publicLine = (property) =>
  [property.area, property.city].filter(Boolean).join(", ") || property.title || "";

export const mapInventoryListing = (listing, section) => ({
  ...listing,
  ListingKey: listing.ListingKey || listing.listingKey,
  ListPrice: listing.ListPrice ?? listing.listPrice ?? null,
  City: listing.City || listing.city || "",
  UnparsedAddress: listing.UnparsedAddress || listing.publicAddress || "",
  publicAddress: listing.publicAddress || listing.UnparsedAddress || "",
  MediaURL: listing.MediaURL || listing.thumbnailUrl || "",
  classificationCategory: section.key,
  classificationLabel: section.label,
});

export const mapOffMarketListing = (property) => ({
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
  PropertySubType: property.propertyType || "",
  createdAt: property.createdAt,
  updatedAt: property.updatedAt,
  listingAccess: property.listingAccess,
  classificationCategory: "off_market",
  classificationLabel: "Off-Market",
});

export const DealPropertyCard = ({ property, onClick }) => (
  <PropertyCard
    property={property}
    imageUrl={property.MediaURL || property.thumbnailUrl || ""}
    onClick={onClick}
    badge={
      property.classificationCategory
        ? { category: property.classificationCategory, label: property.classificationLabel }
        : undefined
    }
    timestamp={property.ModificationTimestamp || property.createdAt || property.updatedAt}
  />
);

const PropertyDealsSection = () => {
  const navigate = useNavigate();
  const { hasAccess, openSignup } = useAuth();
  const [sections, setSections] = useState(EMPTY_SECTIONS);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState({});
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const settle = (request) => request.catch(() => ({ ok: false }));
        const [powerRes, estateRes, offMarketRes] = await Promise.all([
          authFetch(
            `${API_BASE_URL}/api/listings?category=power_of_sale&page=1&limit=${HOMEPAGE_LISTING_LIMIT}&sort=newest&verify=0`
          ),
          authFetch(
            `${API_BASE_URL}/api/listings?category=estate&page=1&limit=${HOMEPAGE_LISTING_LIMIT}&sort=newest&verify=0`
          ),
          authFetch(`${API_BASE_URL}/api/off-market`),
        ].map(settle));

        const [powerData, estateData, offMarketData] = await Promise.all([
          powerRes.ok ? powerRes.json().catch(() => null) : null,
          estateRes.ok ? estateRes.json().catch(() => null) : null,
          offMarketRes.ok ? offMarketRes.json().catch(() => null) : null,
        ]);

        if (cancelled) return;

        const powerListings = (powerData?.listings || [])
          .slice(0, HOMEPAGE_LISTING_LIMIT)
          .map((listing) => mapInventoryListing(listing, SECTIONS[0]));
        const estateListings = (estateData?.listings || [])
          .slice(0, HOMEPAGE_LISTING_LIMIT)
          .map((listing) => mapInventoryListing(listing, SECTIONS[1]));
        const offMarketListings = (offMarketData?.properties || [])
          .slice(0, HOMEPAGE_LISTING_LIMIT)
          .map(mapOffMarketListing);

        setFailed({
          power_of_sale: !powerData || powerData.success === false,
          estate: !estateData || estateData.success === false,
          off_market: !offMarketData || offMarketData.success === false,
        });
        setSections({
          power_of_sale: powerListings,
          estate: estateListings,
          off_market: offMarketListings,
        });
      } catch {
        if (!cancelled) {
          setSections(EMPTY_SECTIONS);
          setFailed({ power_of_sale: true, estate: true, off_market: true });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [hasAccess, reloadKey]);

  const trackCard = (property, section) => {
    trackPropertyClick(property, {
      gated: !hasAccess,
      category: section.key,
    });
  };

  const handleCardClick = (property, section) => {
    if (!property?.ListingKey) return;
    trackCard(property, section);
    if (!hasAccess) {
      openSignup(property);
      return;
    }
    if (section.key === "off_market") {
      navigate(`/off-market/${property.ListingKey}`);
      return;
    }
    navigate(propertyPath(property));
  };

  const cardHref = (property, section) => {
    if (!hasAccess || !property?.ListingKey) return null;
    if (section.key === "off_market") return `/off-market/${property.ListingKey}`;
    return propertyPath(property);
  };

  return (
    <div>
      {SECTIONS.map((section) => {
        const listings = sections[section.key] || EMPTY_SECTIONS[section.key];
        return (
          <section key={section.key} className={`overflow-x-clip ${section.band}`}>
            <div className="mx-auto w-full max-w-[1400px] px-4 py-9 sm:px-6 sm:py-12 md:px-8 md:py-14">
              <DealListingSection
                title={section.title}
                description={section.description}
                viewAllTo={section.path}
                listings={listings}
                loading={loading}
                emptyMessage="No listings in this category yet."
                error={Boolean(failed[section.key])}
                onRetry={() => setReloadKey((key) => key + 1)}
                renderCard={(property) => (
                  <DealListingCard
                    property={property}
                    href={cardHref(property, section)}
                    onActivate={(card) =>
                      cardHref(card, section)
                        ? trackCard(card, section)
                        : handleCardClick(card, section)
                    }
                  />
                )}
              />
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default PropertyDealsSection;
