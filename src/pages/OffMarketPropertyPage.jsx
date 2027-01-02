import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { API_BASE_URL } from "../config";
import { authFetch } from "../utils/authFetch";
import { rememberCampaignParams } from "../utils/trackEvent";
import { useAuth } from "../context/AuthContext";
import { offMarketRecommendations } from "../utils/recommendations";
import { mapOffMarketListing } from "../components/home/PropertyDealsSection";
import SimilarHomes from "../components/properties/SimilarHomes";
import GatedPrice from "../components/gated/GatedPrice";
import PropertyImage from "../components/properties/abra/PropertyImage";
import { ListingState } from "../components/properties/ListingResults";
import showInterestToast from "../components/properties/showInterestToast";
import PropertyViewCount from "../components/SmallComponent/PropertyViewCount";
import PoweredBySearchomes from "../components/SmallComponent/PoweredBySearchomes";
import { listingBathrooms, listingBedrooms } from "../utils/listingCounts";

const placeLine = (property) =>
  [property?.area, property?.city].filter(Boolean).join(", ");

const OffMarketPropertyPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasAccess, loading: authLoading, user, openSignup } = useAuth();
  const [property, setProperty] = useState(null);
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [interest, setInterest] = useState("idle");
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const interestLock = useRef(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  // Reuse the same public inventory when navigating between recommendations.
  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    setInventory(null);
    authFetch(`${API_BASE_URL}/api/off-market`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!controller.signal.aborted && data?.success && Array.isArray(data.properties)) {
          setInventory(data.properties);
        }
      })
      .catch(() => {
        // A failed recommendation request should leave the property usable.
      });
    return () => controller.abort();
  }, [authLoading, hasAccess, reloadKey]);

  useEffect(() => {
    if (!id || authLoading) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      setLoadFailed(false);
      setActiveImage(0);
      setInterest("idle");
      try {
        const res = await authFetch(`${API_BASE_URL}/api/off-market/${encodeURIComponent(id)}`);
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok || !data?.success || !data.property) {
          setProperty(null);
          setError(data?.message || "Property not found");
          setLoadFailed(res.status >= 500);
          return;
        }
        setProperty(data.property);
      } catch {
        if (!cancelled) {
          setProperty(null);
          setError("Unable to load this property");
          setLoadFailed(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, authLoading, hasAccess, reloadKey]);

  const images = property?.images?.length
    ? property.images
    : property?.imageUrl
      ? [property.imageUrl]
      : [];
  const hero = images[activeImage] || images[0] || "";
  const cardProperty = property
    ? {
        ...property,
        ListingKey: property.id,
        ListPrice: property.price,
        City: property.city || property.area || "",
        UnparsedAddress: placeLine(property),
        publicAddress: placeLine(property),
      }
    : null;

  const sendInterest = async () => {
    if (!property) return;
    if (!hasAccess) {
      openSignup(cardProperty);
      return;
    }
    if (interestLock.current) return;
    interestLock.current = true;
    setInterest("sending");
    try {
      const res = await authFetch(`${API_BASE_URL}/api/off-market/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...rememberCampaignParams(),
          name: user?.name || "",
          email: user?.email || "",
          phone: user?.phone || "",
          propertyId: property.id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Unable to send your interest");
      }
      setInterest("sent");
      showInterestToast({
        listingKey: property.id,
        tone: "success",
        title: "Interest received",
        body: "We’ve received your interest in this property.",
        autoClose: 5000,
      });
    } catch {
      setInterest("idle");
      showInterestToast({
        listingKey: property.id,
        tone: "error",
        title: "Couldn’t send interest",
        body: "We couldn’t send your interest. Please try again.",
        autoClose: 8000,
      });
    } finally {
      interestLock.current = false;
    }
  };

  if (loading || authLoading) {
    return <p role="status" className="px-4 py-16 text-center text-gray-500">Loading property...</p>;
  }

  if (error || !property) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        {loadFailed ? (
          <ListingState
            tone="error"
            title="We couldn't load this property"
            message="Check your connection and try again."
            actionLabel="Try again"
            onAction={() => setReloadKey((key) => key + 1)}
          />
        ) : (
          <ListingState
            title="This listing is unavailable"
            message={error || "Property not found"}
          />
        )}
        <Link to="/off-market/all" className="inline-flex min-h-11 items-center font-medium text-[#397DCD]">
          Back to off-market homes
        </Link>
      </div>
    );
  }

  const beds = listingBedrooms({ BedroomsTotal: property.beds });
  const baths = listingBathrooms({ BathroomsTotalInteger: property.baths });

  return (
    <div className="mx-auto max-w-6xl px-4 pt-2 pb-12 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-2 inline-flex min-h-11 min-w-11 items-center gap-2 text-sm text-gray-600 hover:text-gray-900 sm:mb-4"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 lg:gap-8">
        <div className="min-w-0 space-y-3 lg:col-span-3">
          <div className="aspect-[4/3] overflow-hidden rounded-xl bg-gray-100">
            <PropertyImage src={hero} alt={property.title || "Off-market property"} />
          </div>
          {images.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1">
              {images.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={activeImage === index}
                  onClick={() => setActiveImage(index)}
                  className={`h-16 w-24 shrink-0 overflow-hidden rounded-md border-2 ${
                    activeImage === index ? "border-[#397DCD]" : "border-transparent"
                  }`}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="min-w-0 lg:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#2864a5]">Off-Market</p>
          <h1 className="mt-2 break-words text-2xl font-semibold text-[#142333]">{property.title}</h1>
          <p className="mt-2 break-words text-base text-gray-600 sm:text-sm">{placeLine(property) || "Location available on request"}</p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <GatedPrice
              price={property.price}
              property={cardProperty}
              className="min-w-0 text-[clamp(1.5rem,7vw,1.875rem)] font-semibold leading-tight text-[#142333]"
            />
            <button
              type="button"
              onClick={sendInterest}
              disabled={interest === "sending" || interest === "sent"}
              aria-busy={interest === "sending"}
              className={`min-h-11 whitespace-nowrap rounded-lg px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-default ${interest === "sent" ? "bg-[#24558F]" : "bg-[#397DCD] hover:bg-[#2f6bb3] disabled:opacity-60"}`}
            >
              {interest === "sending" ? "Sending..." : interest === "sent" ? "Interest sent" : "Interested"}
            </button>
          </div>
          <PoweredBySearchomes className="mt-3" />
          <PropertyViewCount property={cardProperty} size="lg" className="mt-1" />

          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm text-gray-700">
            {[
              ["Bedrooms", beds !== "N/A" ? beds : null],
              ["Bathrooms", baths !== "N/A" ? baths : null],
              ["Size", property.sqft ? `${Number(property.sqft).toLocaleString("en-CA")} sqft` : null],
              ["Type", property.propertyType],
              ["Availability", property.availability],
            ]
              .filter(([, value]) => value !== null && value !== undefined && value !== "")
              .map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-lg border border-[#e4e9ef] bg-[#f8fafc] px-3 py-2">
                  <dt className="text-xs text-[#697586]">{label}</dt>
                  <dd className="mt-0.5 break-words font-medium text-[#142333]">{value}</dd>
                </div>
              ))}
          </dl>
        </div>
      </div>

      {property.description ? (
        <section className="mt-10">
          <h2 className="text-lg font-semibold text-[#142333]">Description</h2>
          <p className="mt-3 max-w-[65ch] whitespace-pre-line break-words text-base leading-7 text-gray-700 sm:text-sm sm:leading-6">{property.description}</p>
        </section>
      ) : null}

      {property.amenities?.length ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold text-[#142333]">Amenities</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {property.amenities.map((amenity) => (
              <span key={amenity} className="max-w-full break-words rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700">
                {amenity}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {inventory && (
        <SimilarHomes
          offMarket
          property={cardProperty}
          recommendations={offMarketRecommendations(property, inventory).map(mapOffMarketListing)}
        />
      )}
    </div>
  );
};

export default OffMarketPropertyPage;
