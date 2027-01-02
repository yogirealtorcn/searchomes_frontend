import { listingKeyFromSlug, propertyPath } from "../../utils/propertyUrl";
import { findRecommendations } from "../../utils/recommendations";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FaArrowLeft, FaChevronLeft, FaChevronRight, FaTimes } from "react-icons/fa";
import {
  Bath,
  BedDouble,
  Briefcase,
  Building2,
  ClipboardList,
  Globe,
  Home,
  Lock,
  Map as MapIcon,
  MapPin,
  Receipt,
  Ruler,
  Signpost,
  Tag,
} from "lucide-react";
import { API_BASE_URL } from "../../config";
import { authFetch } from "../../utils/authFetch";
import { useAuth } from "../../context/AuthContext";
import GatedPrice from "../gated/GatedPrice";
import GatedAddress from "../gated/GatedAddress";
import PropertyViewCount from "../SmallComponent/PropertyViewCount";
import PoweredBySearchomes from "../SmallComponent/PoweredBySearchomes";
import TimeDisplay from "../SmallComponent/TimeDisplay";
import { getListingTimestamp } from "../../utils/fakeViewCount";
import MortgageCalculator from "./abra/MortgageCalculator";
import InterestedButton from "./InterestedButton";
import PropertyShareMenu from "./PropertyShareMenu";
import { listingStatusClassName, listingStatusLabel } from "../../utils/listingStatus";
import SimilarHomes from "./SimilarHomes";
import PropertyImage from "./abra/PropertyImage";
import { useDialog } from "../../hooks/useDialog";
import { listingBathrooms, listingBedrooms } from "../../utils/listingCounts";

const escapeOData = (value) =>
  String(value || "").replace(/'/g, "''").trim();

const formatDate = (value) => {
  if (!value) return "N/A";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "N/A" : date.toLocaleDateString();
};

const uniqueMedia = (items = []) =>
  items.reduce((acc, current) => {
    const baseKey = String(current.MediaKey || "").split("-")[0];
    if (!baseKey) return acc;
    const exists = acc.some(
      (item) => String(item.MediaKey || "").split("-")[0] === baseKey
    );
    if (!exists) {
      const versions = items.filter((item) =>
        String(item.MediaKey || "").startsWith(baseKey)
      );
      const original =
        versions.find(
          (item) =>
            !String(item.MediaKey).includes("-t") &&
            !String(item.MediaKey).includes("-m") &&
            !String(item.MediaKey).includes("-l")
        ) || versions[0];
      if (original) acc.push(original);
    }
    return acc;
  }, []);

const buildPriceChangeRows = (property, history) => {
  const rows = [];
  const seen = new Set();
  const addRow = (row) => {
    const key = `${row.listingKey}|${row.date || ""}|${row.from}|${row.to}`;
    if (seen.has(key)) return;
    seen.add(key);
    rows.push(row);
  };

  [property, ...(history || [])].forEach((item) => {
    if (!item) return;
    if (
      item.PreviousListPrice != null &&
      item.ListPrice != null &&
      Number(item.PreviousListPrice) !== Number(item.ListPrice)
    ) {
      addRow({
        listingKey: item.ListingKey,
        date:
          item.PriceChangeTimestamp ||
          item.ModificationTimestamp ||
          item.OriginalEntryTimestamp,
        from: item.PreviousListPrice,
        to: item.ListPrice,
        property: item,
      });
    }
  });

  const chronological = [...(history || [])].sort(
    (a, b) =>
      new Date(a.OriginalEntryTimestamp || 0).getTime() -
      new Date(b.OriginalEntryTimestamp || 0).getTime()
  );
  for (let i = 1; i < chronological.length; i += 1) {
    const prev = chronological[i - 1];
    const curr = chronological[i];
    if (
      prev?.ListPrice != null &&
      curr?.ListPrice != null &&
      Number(prev.ListPrice) !== Number(curr.ListPrice)
    ) {
      addRow({
        listingKey: curr.ListingKey,
        date: curr.OriginalEntryTimestamp || curr.ModificationTimestamp,
        from: prev.ListPrice,
        to: curr.ListPrice,
        property: curr,
      });
    }
  }

  return rows.sort(
    (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
  );
};

const compact = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const factText = (value) => {
  if (value == null) return "";
  const text = Array.isArray(value) ? value.filter(Boolean).join(", ") : String(value).trim();
  return text === "N/A" ? "" : text;
};

const formatNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString("en-CA", { maximumFractionDigits: 2 }) : factText(value);
};

const lotUnit = (units) => {
  const unit = factText(units).toLowerCase();
  if (unit.startsWith("f")) return "ft";
  if (unit.startsWith("m")) return "m";
  return unit;
};

const WIDE_FACTS = new Set(["Brokerage", "Cross street"]);

const buildSummaryFacts = (property, { showCity }) => {
  const beds = listingBedrooms(property);
  const baths = listingBathrooms(property);
  const area = factText(property.LivingAreaRange || property.LivingArea);
  const unit = lotUnit(property.LotSizeUnits);
  const lot = [property.LotWidth, property.LotDepth]
    .filter((value) => Number(value) > 0)
    .map(formatNumber);
  const lotLabel = lot.length === 2 ? "Lot size" : Number(property.LotWidth) > 0 ? "Lot width" : "Lot depth";
  const country = factText(property.Country);
  const tax = Number(property.TaxAnnualAmount);
  const type = factText(property.PropertySubType || property.BoardPropertyType);
  const category = factText(property.PropertyType);

  return [
    [BedDouble, "Bedrooms", factText(beds)],
    [Bath, "Bathrooms", factText(baths)],
    [Home, "Living area", area && `${formatNumber(area)} sq ft`],
    [Building2, "Property type", type],
    [ClipboardList, "Category", category !== type ? category : ""],
    [Tag, "Listing type", factText(property.TransactionType || property.MlsStatus)],
    [Ruler, lotLabel, lot.length ? `${lot.join(" × ")}${unit ? ` ${unit}` : ""}` : ""],
    [Receipt, "Annual tax", tax > 0 ? `$${formatNumber(tax)}` : ""],
    [MapPin, "City", showCity ? factText(property.City) : ""],
    [MapIcon, "Community", factText(property.CityRegion)],
    [Globe, "Country", country === "CA" ? "Canada" : country],
    [Briefcase, "Brokerage", factText(property.ListOfficeName)],
    [Signpost, "Cross street", factText(property.CrossStreet)],
  ].filter(([, , value]) => value);
};

const firstFact = (...values) => values.map(factText).find(Boolean) || "";

const yesNo = (value) => {
  if (value === true || value === "Yes") return "Yes";
  if (value === false || value === "No") return "No";
  return factText(value);
};

const shortDate = (value) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
};

const measure = (value, units) => {
  if (!(Number(value) > 0)) return "";
  const unit = lotUnit(units);
  return `${formatNumber(value)}${unit ? ` ${unit}` : ""}`;
};

const daysOnSite = (property) => {
  if (property.DaysOnMarket != null && property.DaysOnMarket !== "") return factText(property.DaysOnMarket);
  const start = new Date(property.OriginalEntryTimestamp || property.ListingContractDate || "");
  if (Number.isNaN(start.getTime())) return "";
  return String(Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000)));
};

const buildKeyFacts = (property) => {
  const tax = Number(property.TaxAnnualAmount);
  const area = factText(property.LivingAreaRange || property.LivingArea);
  return [
    ["Tax", tax > 0 ? `$${formatNumber(tax)}${property.TaxYear ? ` (${property.TaxYear})` : ""}` : ""],
    ["Listing Key", property.ListingKey],
    ["Property Type", property.PropertyType],
    ["Data Source", "PROPTX"],
    ["Building Age", firstFact(property.BuildingAge, property.ApproximateAge)],
    ["Listing Brokerage", property.ListOfficeName],
    ["Size", area && `${formatNumber(area)} sq ft`],
    ["Days on Site", daysOnSite(property)],
    ["Parking", firstFact(property.ParkingSpaces, property.ParkingTotal)],
    ["Basement", property.Basement],
    ["Added to Searchomes", shortDate(property.OriginalEntryTimestamp)],
    ["Updated on", shortDate(property.ModificationTimestamp)],
  ];
};

const buildDetails = (property) => {
  const lotArea = Number(property.LotSizeArea) > 0
    ? `${formatNumber(property.LotSizeArea)} ${factText(property.LotSizeAreaUnits).toLowerCase()}`.trim()
    : property.LotSizeRangeAcres
      ? `${property.LotSizeRangeAcres} acres`
      : "";
  return [
    ["Property Type", property.PropertyType],
    ["Style", property.ArchitecturalStyle],
    ["Fronting on", firstFact(property.FrontingOn, property.DirectionFaces)],
    ["Exposure", property.Exposure],
    ["Community", property.Community || property.CityRegion],
    ["Municipality", property.Municipality || property.City],
    ["Bedrooms", listingBedrooms(property)],
    ["Bathrooms", listingBathrooms(property)],
    ["Basement Type", firstFact(property.BasementType, property.Basement)],
    ["Kitchens", property.KitchensTotal],
    ["Rooms", firstFact(property.RoomsTotal, property.RoomsAboveGrade)],
    ["Fireplace", yesNo(property.FireplaceYN)],
    ["Cooling", property.Cooling],
    ["Heating Type", firstFact(property.HeatingType, property.HeatType)],
    ["Electricity", yesNo(property.Electricity ?? property.ElectricOnPropertyYN ?? property.ElectricYNA)],
    ["Building Age", firstFact(property.BuildingAge, property.ApproximateAge)],
    ["Structures", property.OtherStructures],
    ["Driveway", property.Driveway],
    ["Parking Features", property.ParkingFeatures],
    ["Garage", property.GarageType],
    ["Parking Places", firstFact(property.ParkingSpaces, property.ParkingTotal)],
    ["Property Features", property.PropertyFeatures],
    ["Sewer", firstFact(property.Sewer, property.Sewage)],
    ["Frontage", measure(property.FrontageLength || property.LotWidth, property.LotSizeUnits)],
    ["Depth", measure(property.LotDepth, property.LotSizeUnits)],
    ["Lot Size", lotArea],
    ["Cross Street", property.CrossStreet],
  ];
};

const FactList = ({ rows, empty }) => {
  const visible = rows
    .map(([label, value]) => [label, factText(value)])
    .filter(([, value]) => value);
  if (!visible.length) {
    return <p className="py-8 text-center text-sm text-[#697586]">{empty}</p>;
  }
  return (
    <dl className="grid grid-cols-1 md:grid-cols-2 md:gap-x-10">
      {visible.map(([label, value]) => (
        <div
          key={label}
          className="flex min-w-0 items-start justify-between gap-6 border-b border-[#eef1f4] py-3 text-sm leading-5 last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
        >
          <dt className="max-w-[45%] shrink-0 text-[#697586]">{label}</dt>
          <dd className="min-w-0 break-words text-right font-medium text-[#142333]">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

const roomSize = (room) => {
  if (factText(room.RoomDimensions)) return factText(room.RoomDimensions);
  const unit = lotUnit(room.RoomLengthWidthUnits);
  const length = Number(room.RoomLength);
  const width = Number(room.RoomWidth);
  const suffix = unit ? ` ${unit}` : "";
  if (length > 0 && width > 0) return `${formatNumber(length)} × ${formatNumber(width)}${suffix}`;
  if (Number(room.RoomArea) > 0) return `${formatNumber(room.RoomArea)} ${factText(room.RoomAreaUnits).toLowerCase()}`.trim();
  if (length > 0) return `Length ${formatNumber(length)}${suffix}`;
  if (width > 0) return `Width ${formatNumber(width)}${suffix}`;
  return "";
};

const RoomList = ({ rooms }) => {
  if (!rooms.length) {
    return (
      <p className="py-8 text-center text-sm text-[#697586]">
        No room information available for this property.
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-1 md:grid-cols-2 md:gap-x-10">
      {[...rooms]
        .sort((a, b) => (a.Order || 0) - (b.Order || 0))
        .map((room, index) => {
          const size = roomSize(room);
          const features = [
            ...new Set(
              [room.RoomFeature1, room.RoomFeature2, room.RoomFeature3, ...(room.RoomFeatures || [])].filter(Boolean)
            ),
          ];
          return (
            <li
              key={room.RoomKey || `${room.RoomType}-${index}`}
              className="min-w-0 border-b border-[#eef1f4] py-3 text-sm leading-5 last:border-b-0 md:[&:nth-last-child(2):nth-child(odd)]:border-b-0"
            >
              <div className="flex items-start justify-between gap-6">
                <div className="min-w-0">
                  <h3 className="break-words font-medium text-[#142333]">{room.RoomType || "Room"}</h3>
                  {room.RoomLevel ? (
                    <p className="text-xs leading-4 text-[#697586]">{room.RoomLevel}</p>
                  ) : null}
                </div>
                {size ? (
                  <p className="shrink-0 text-right font-medium tabular-nums text-[#142333]">{size}</p>
                ) : null}
              </div>
              {room.RoomDescription ? (
                <p className="mt-1.5 break-words text-[#697586]">{room.RoomDescription}</p>
              ) : null}
              {features.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {features.map((feature) => (
                    <span key={feature} className="rounded-full bg-[#F7F8FA] px-2.5 py-0.5 text-xs leading-4 text-[#142333]">
                      {feature}
                    </span>
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
    </ul>
  );
};

const DETAIL_TABS = ["Client Remarks", "Key Facts", "Details", "Rooms"];

const DETAIL_LOCK_MESSAGES = {
  "Client Remarks": "client remarks for this property",
  "Key Facts": "key facts for this property",
  Details: "details for this property",
  Rooms: "rooms for this property",
};

const LockedSection = ({ property, children }) => {
  const { openSignup } = useAuth();
  return (
    <div className="flex flex-col items-center gap-2 px-2 py-6 text-center">
      <Lock className="h-5 w-5 text-[#24558F]" strokeWidth={2} aria-hidden="true" />
      <p className="text-sm leading-6 text-gray-500 sm:text-base">
        <button
          type="button"
          onClick={() => openSignup(property)}
          className="font-semibold text-[#24558F] underline-offset-2 hover:underline"
        >
          Unlock listing details
        </button>{" "}
        to view {children}.
      </p>
    </div>
  );
};

const PropertyDetailPage = () => {
  const { slug } = useParams();
  const listingKey = listingKeyFromSlug(slug);
  const navigate = useNavigate();
  const { hasAccess, loading: authLoading } = useAuth();

  const [property, setProperty] = useState(null);
  const [images, setImages] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [recImages, setRecImages] = useState({});
  const [listingHistory, setListingHistory] = useState([]);
  const [propertyRooms, setPropertyRooms] = useState([]);
  const [historyTab, setHistoryTab] = useState("listing");
  const [detailTab, setDetailTab] = useState("Client Remarks");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchImages = useCallback(async (key) => {
    try {
      const res = await authFetch(
        `${API_BASE_URL}/api/proxy/Media?$filter=ResourceRecordKey eq '${escapeOData(key)}'`
      );
      if (!res.ok) return [];
      const data = await res.json();
      return uniqueMedia(data?.value || []);
    } catch {
      return [];
    }
  }, []);

  const fetchListingHistory = useCallback(async (address) => {
    const cleanAddress = String(address || "").trim();
    if (!cleanAddress) {
      setListingHistory([]);
      return;
    }
    try {
      const res = await authFetch(
        `${API_BASE_URL}/api/proxy/Property?$filter=contains(UnparsedAddress, '${escapeOData(
          cleanAddress
        )}')`
      );
      if (!res.ok) throw new Error("Failed to load listing history");
      const data = await res.json();
      setListingHistory(data?.value || []);
    } catch (err) {
      console.error("Error fetching listing history:", err);
      setListingHistory([]);
    }
  }, []);

  const fetchRooms = useCallback(async (key) => {
    try {
      const res = await authFetch(
        `${API_BASE_URL}/api/proxy/PropertyRooms?$filter=ListingKey eq '${escapeOData(key)}'`
      );
      if (!res.ok) {
        setPropertyRooms([]);
        return;
      }
      const data = await res.json();
      setPropertyRooms(data?.value || []);
    } catch (err) {
      console.error("Error fetching property rooms:", err);
      setPropertyRooms([]);
    }
  }, []);

  const fetchProperty = useCallback(async () => {
    // Wait for the session so locked data never replaces unlocked data.
    if (!listingKey || authLoading) return;
    setLoading(true);
    setError("");
    setActiveImage(0);
    setShowAllPhotos(false);
    setHistoryTab("listing");
    setDetailTab("Client Remarks");
    try {
      try {
        await authFetch(
          `${API_BASE_URL}/api/listings/${encodeURIComponent(listingKey)}`
        );
      } catch {
        // Inventory verification is best-effort; the detail fetch still runs.
      }
      const res = await authFetch(
        `${API_BASE_URL}/api/proxy/Property?$filter=ListingKey eq '${escapeOData(listingKey)}'&$top=1`
      );
      if (!res.ok) throw new Error("Failed to load property");
      const data = await res.json();
      const item = data?.value?.[0];
      if (!item) {
        setProperty(null);
        setError("Property not found");
        setRecommendations([]);
        setImages([]);
        setListingHistory([]);
        setPropertyRooms([]);
        return;
      }
      setProperty(item);
      const imgs = await fetchImages(item.ListingKey);
      setImages(imgs);
      // Show the property now; history, rooms and similar homes fill in after.
      setRecommendations([]);
      setListingHistory([]);
      setPropertyRooms([]);
      setLoading(false);
      if (hasAccess && item.listingAccess !== "gated") {
        await Promise.all([
          fetchListingHistory(item.UnparsedAddress),
          fetchRooms(item.ListingKey),
        ]);
      }

      const recs = await findRecommendations(item, async (filter, top) => {
        try {
          const recRes = await authFetch(
            `${API_BASE_URL}/api/proxy/Property?$filter=${encodeURIComponent(filter)}&$top=${top}&$orderby=ModificationTimestamp desc`
          );
          if (!recRes.ok) return [];
          const recData = await recRes.json();
          return recData?.value || [];
        } catch {
          return [];
        }
      });
      setRecommendations(recs);
      const imageEntries = await Promise.all(
        recs.map(async (rec) => {
          const media = await fetchImages(rec.ListingKey);
          return [rec.ListingKey, media[0]?.MediaURL || ""];
        })
      );
      setRecImages(Object.fromEntries(imageEntries));
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong");
      setProperty(null);
    } finally {
      setLoading(false);
    }
  }, [
    listingKey,
    fetchImages,
    fetchListingHistory,
    fetchRooms,
    hasAccess,
    authLoading,
  ]);

  useEffect(() => {
    fetchProperty();
    window.scrollTo(0, 0);
  }, [fetchProperty]);

  // Older links have only the MLS number; show the full URL without a new page view.
  useEffect(() => {
    if (!property || property.ListingKey !== listingKey) return;
    const path = propertyPath(property);
    if (window.location.pathname === path) return;
    window.history.replaceState(
      window.history.state,
      "",
      `${path}${window.location.search}${window.location.hash}`
    );
  }, [property, listingKey]);

  const sortedHistory = useMemo(
    () =>
      [...listingHistory].sort(
        (a, b) =>
          new Date(b.OriginalEntryTimestamp || 0).getTime() -
          new Date(a.OriginalEntryTimestamp || 0).getTime()
      ),
    [listingHistory]
  );

  const priceChanges = useMemo(
    () => buildPriceChangeRows(property, listingHistory),
    [property, listingHistory]
  );

  const galleryOpen = showAllPhotos && images.length > 0;
  const galleryRef = useDialog(galleryOpen, () => setShowAllPhotos(false));
  useEffect(() => {
    if (!galleryOpen) return undefined;
    const top = window.scrollY;
    return () => {
      if (window.scrollY !== top) window.scrollTo(0, top);
    };
  }, [galleryOpen]);
  const swipeRef = useRef(null);
  const stepImage = (delta) =>
    setActiveImage((prev) => (prev + delta + images.length) % images.length);
  const swipeHandlers = {
    onTouchStart: (event) => {
      const touch = event.touches[0];
      swipeRef.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
    },
    onTouchEnd: (event) => {
      const start = swipeRef.current;
      swipeRef.current = null;
      if (!start || images.length < 2) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(touch.clientY - start.y)) {
        stepImage(dx < 0 ? 1 : -1);
      }
    },
  };

  if (loading) {
    return (
      <div role="status" className="max-w-6xl mx-auto px-4 py-16 text-center text-gray-500">
        Loading property...
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center">
        <p role="alert" className="text-gray-600 mb-4">
          {error && error !== "Property not found"
            ? "We couldn't load this property. Check your connection and try again."
            : "Property not found"}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {error && error !== "Property not found" ? (
            <button type="button" onClick={fetchProperty} className="site-button">
              Try again
            </button>
          ) : null}
          <button type="button" onClick={() => navigate(-1)} className="site-button-secondary">
            Go back
          </button>
        </div>
      </div>
    );
  }

  const hero = images[activeImage]?.MediaURL;
  const listingTime = getListingTimestamp(property);
  const locked = !hasAccess || property.listingAccess === "gated";
  const mapQuery = property.UnparsedAddress || property.publicAddress || property.City;
  const summaryFacts = locked
    ? []
    : buildSummaryFacts(property, {
        showCity: !(
          property.City &&
          compact(property.UnparsedAddress).includes(compact(property.City))
        ),
      });

  return (
    <div className="max-w-6xl mx-auto px-4 pt-2 pb-12 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex min-h-11 items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-2 sm:mb-4"
      >
        <FaArrowLeft /> Back to results
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 lg:gap-8">
        <div className="min-w-0 lg:col-span-3 space-y-4">
          <button
            type="button"
            className="relative block w-full rounded-xl overflow-hidden bg-gray-100 aspect-[4/3]"
            aria-label={images.length ? "Open photo gallery" : "No photos available"}
            aria-describedby={listingTime ? "property-update-age" : undefined}
            disabled={!images.length}
            onClick={() => images.length && setShowAllPhotos(true)}
            {...swipeHandlers}
          >
            <PropertyImage src={hero} alt="Property photo" />
            {listingStatusLabel(property) ? (
              <span className={`${listingStatusClassName(property)} pointer-events-none absolute left-3 top-3`}>
                {listingStatusLabel(property)}
              </span>
            ) : null}
            {listingTime && (
              <span id="property-update-age" className="pointer-events-none absolute bottom-3 left-3 flex">
                <span className="sr-only">Last updated </span>
                <TimeDisplay timestamp={listingTime} />
              </span>
            )}
            {images.length > 1 ? (
              <span className="listing-badge absolute bottom-3 right-3">
                {activeImage + 1} / {images.length}
              </span>
            ) : null}
          </button>

          {images.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <div className="flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain pb-1">
                {images.slice(0, 8).map((img, index) => (
                  <button
                    key={img.MediaKey || index}
                    type="button"
                    aria-label={`Open photo ${index + 1}`}
                    onClick={() => {
                      setActiveImage(index);
                      setShowAllPhotos(true);
                    }}
                    className={`flex-shrink-0 rounded-md overflow-hidden border-2 ${
                      activeImage === index
                        ? "border-[#397DCD]"
                        : "border-transparent"
                    }`}
                  >
                    <img
                      src={img.MediaURL}
                      alt=""
                      className="h-16 w-24 object-cover"
                    />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="min-h-11 shrink-0 self-start text-sm text-[#397DCD] font-medium whitespace-nowrap sm:self-auto"
                onClick={() => setShowAllPhotos(true)}
              >
                {images.length > 1
                  ? `See all ${images.length} photos`
                  : "View full photo"}
              </button>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-3 sm:gap-4">
              <h1 className="flex min-w-0 items-center text-2xl font-bold leading-tight text-[#142333] sm:text-3xl">
                <GatedPrice
                  price={property.ListPrice}
                  property={property}
                  className="text-2xl font-bold leading-tight text-[#142333] sm:text-3xl"
                />
              </h1>
              <div className="flex shrink-0 items-center gap-2">
                <PropertyShareMenu
                  title={
                    locked
                      ? property.publicAddress ||
                        [property.CityRegion, property.City].filter(Boolean).join(", ") ||
                        "Searchomes listing"
                      : property.UnparsedAddress ||
                        property.publicAddress ||
                        "Searchomes listing"
                  }
                />
                <InterestedButton property={property} />
              </div>
            </div>

            <div className="mt-3 space-y-2">
              <PoweredBySearchomes />
              <PropertyViewCount
                property={property}
                listedAt={listingTime}
                size="lg"
                className="!flex !gap-2 leading-5 sm:leading-6"
              />
              <div className="flex items-start gap-2 text-sm leading-5 text-gray-600 sm:text-base sm:leading-6">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#24558F] sm:mt-1" strokeWidth={2.25} aria-hidden="true" />
                <div className="min-w-0 flex-1 break-words">
                  <GatedAddress
                    address={property.UnparsedAddress}
                    publicAddress={property.publicAddress}
                    county={property.CountyOrParish}
                    property={property}
                    className="text-sm leading-5 sm:text-base sm:leading-6"
                  />
                  {hasAccess && property.PostalCode && property.listingAccess !== "gated" && !compact(property.UnparsedAddress).includes(compact(property.PostalCode)) ? (
                    <p className="text-sm text-gray-500">{property.PostalCode}</p>
                  ) : null}
                </div>
              </div>
            </div>

            {locked ? (
              <div className="mt-5 rounded-xl border border-[#e4e9ef] bg-white p-4 sm:p-5">
                <LockedSection property={property}>the full details of this property</LockedSection>
              </div>
            ) : summaryFacts.length > 0 ? (
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 rounded-xl border border-[#e4e9ef] bg-white p-4 sm:grid-cols-3 sm:gap-x-6 sm:p-5">
                {summaryFacts.map(([Icon, label, value]) => (
                  <div
                    key={label}
                    className={`min-w-0 ${WIDE_FACTS.has(label) ? "col-span-full border-t border-[#eef1f4] pt-4" : ""}`}
                  >
                    <dt className="flex items-center gap-1.5 text-xs font-medium leading-4 text-[#697586]">
                      <Icon className="h-4 w-4 shrink-0 text-[#24558F]" strokeWidth={2} aria-hidden="true" />
                      <span className="truncate">{label}</span>
                    </dt>
                    <dd className="mt-1 break-words text-sm font-semibold leading-5 text-[#142333]">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        </div>

        <div className="hidden min-w-0 lg:col-span-2 lg:block space-y-6">
          <div className="rounded-xl border border-[#e4e9ef] bg-white p-4 sm:p-5">
            <h2 className="mb-4 text-lg font-semibold leading-6 text-[#142333]">
              Mortgage estimate
            </h2>
            <MortgageCalculator
              embedded
              amount={locked ? undefined : property.ListPrice}
            />
          </div>
        </div>
      </div>

      <section className="mt-10 rounded-xl border border-gray-200 bg-white p-4 sm:p-6 shadow-sm">
        <div className="flex border-b">
          {[
            ["listing", "Listing History"],
            ["price", "Price Changes"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={historyTab === key}
              className={`min-h-11 min-w-0 flex-1 px-2 py-3 text-sm sm:text-base ${
                historyTab === key
                  ? "border-b-2 border-[#397DCD] text-[#397DCD] font-semibold"
                  : "text-gray-600 hover:text-[#397DCD]"
              }`}
              onClick={() => setHistoryTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {historyTab === "listing" ? (
          <div className="mt-6 overflow-x-auto overscroll-x-contain">
            {locked ? (
              <LockedSection property={property}>listing history for this address</LockedSection>
            ) : sortedHistory.length === 0 ? (
              <p className="text-center py-4 text-gray-500">
                No listing history found for this address
              </p>
            ) : (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                  <tr>
                    {["Listing Key", "Status", "Price", "Date Listed"].map(
                      (heading) => (
                        <th
                          key={heading}
                          className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider"
                        >
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {sortedHistory.map((item) => (
                    <tr key={item.ListingKey}>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {item.ListingKey}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {item.MlsStatus || "N/A"}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <GatedPrice
                          price={item.ListPrice}
                          property={item}
                          className="font-semibold text-black"
                        />
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">
                        {formatDate(item.OriginalEntryTimestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto overscroll-x-contain">
            {locked ? (
              <LockedSection property={property}>price changes</LockedSection>
            ) : priceChanges.length === 0 ? (
              <p className="text-center py-4 text-gray-500">
                No price changes recorded.
              </p>
            ) : (
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                  <tr>
                    {["Date", "Listing Key", "Previous Price", "New Price", "Change"].map(
                      (heading) => (
                        <th
                          key={heading}
                          className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider"
                        >
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {priceChanges.map((row) => {
                    const delta = Number(row.to) - Number(row.from);
                    return (
                      <tr key={`${row.listingKey}-${row.date}-${row.from}-${row.to}`}>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {formatDate(row.date)}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {row.listingKey}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <GatedPrice
                            price={row.from}
                            property={row.property}
                            className="font-semibold text-black"
                          />
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <GatedPrice
                            price={row.to}
                            property={row.property}
                            className="font-semibold text-black"
                          />
                        </td>
                        <td
                          className={`px-4 py-3 text-sm font-medium ${
                            delta < 0 ? "text-green-700" : "text-red-700"
                          }`}
                        >
                          {hasAccess
                            ? `${delta > 0 ? "+" : delta < 0 ? "-" : ""}$${Math.abs(delta).toLocaleString()}`
                            : "Unlock"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-[#e4e9ef] bg-white px-4 pb-2 pt-2 sm:px-6 sm:pb-4 sm:pt-3">
        <div className="mb-1 flex border-b border-[#e4e9ef]">
          {DETAIL_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={detailTab === tab}
              className={`-mb-px min-h-11 min-w-0 flex-1 border-b-2 px-2 py-3 text-center text-sm font-semibold sm:px-4 ${
                detailTab === tab
                  ? "border-[#24558F] text-[#24558F]"
                  : "border-transparent text-[#697586] hover:text-[#142333]"
              }`}
              onClick={() => setDetailTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {locked ? (
          <LockedSection property={property}>{DETAIL_LOCK_MESSAGES[detailTab]}</LockedSection>
        ) : (
          <>
            {detailTab === "Client Remarks" && (
              <div className="px-1 py-5 sm:px-2">
                <h2 className="mb-3 text-lg font-semibold leading-6 text-[#142333]">Client Remarks</h2>
                {factText(property.PublicRemarks) ? (
                  <p className="whitespace-pre-wrap break-words text-sm leading-6 text-[#142333] sm:text-base sm:leading-7">
                    {property.PublicRemarks}
                  </p>
                ) : (
                  <p className="text-sm leading-6 text-gray-500">No client remarks available for this property.</p>
                )}
              </div>
            )}
            {detailTab === "Key Facts" && (
              <FactList rows={buildKeyFacts(property)} empty="No key facts available for this property." />
            )}
            {detailTab === "Details" && (
              <FactList rows={buildDetails(property)} empty="No details available for this property." />
            )}
            {detailTab === "Rooms" && <RoomList rooms={propertyRooms} />}
          </>
        )}
      </section>

      {locked ? (
        <section className="mt-6 rounded-xl border border-[#e4e9ef] bg-white p-4 sm:p-6">
          <h2 className="text-lg font-semibold leading-6 text-[#142333]">Map</h2>
          <LockedSection property={property}>the map for this property</LockedSection>
        </section>
      ) : mapQuery ? (
        <iframe
          className="w-full h-72 mt-8 rounded-xl border border-gray-200"
          src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`}
          allowFullScreen
          loading="lazy"
          title="Property Location"
        />
      ) : null}

      <div className="mt-10 lg:hidden">
        <div className="rounded-xl border border-[#e4e9ef] bg-white p-4 sm:p-5">
          <h2 className="mb-4 text-lg font-semibold leading-6 text-[#142333]">
            Mortgage estimate
          </h2>
          <MortgageCalculator
            embedded
            amount={locked ? undefined : property.ListPrice}
          />
        </div>
      </div>

      <SimilarHomes property={property} recommendations={recommendations} images={recImages} />

      {showAllPhotos && images.length > 0 && (
        <div
          ref={galleryRef}
          role="dialog"
          aria-modal="true"
          aria-label="Property photos"
          tabIndex={-1}
          className="fixed inset-0 h-dvh bg-black bg-opacity-90 z-[99999] flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          onKeyDown={(event) => {
            if (images.length < 2) return;
            if (event.key === "ArrowLeft") stepImage(-1);
            if (event.key === "ArrowRight") stepImage(1);
          }}
        >
          <div className="flex justify-between items-center px-2 py-2 sm:p-4 bg-black bg-opacity-75">
            <button
              type="button"
              aria-label="Close photo gallery"
              className="site-icon-button text-white text-lg hover:bg-white/10"
              onClick={() => setShowAllPhotos(false)}
            >
              <FaTimes />
            </button>
            <span className="text-white tabular-nums" aria-live="polite">
              {activeImage + 1} of {images.length}
            </span>
            <div className="w-11" />
          </div>
          <div className="min-h-0 flex-grow relative flex items-center justify-center overflow-hidden touch-pan-y" {...swipeHandlers}>
            <img
              src={images[activeImage]?.MediaURL}
              alt={`Property photo ${activeImage + 1}`}
              className="max-w-full max-h-full object-contain"
            />
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-black bg-opacity-50 text-white p-3 rounded-full"
                  onClick={() =>
                    setActiveImage((prev) =>
                      prev === 0 ? images.length - 1 : prev - 1
                    )
                  }
                >
                  <FaChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-black bg-opacity-50 text-white p-3 rounded-full"
                  onClick={() =>
                    setActiveImage((prev) =>
                      prev === images.length - 1 ? 0 : prev + 1
                    )
                  }
                >
                  <FaChevronRight size={24} />
                </button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="p-2 sm:p-4 bg-black bg-opacity-75">
              <div className="flex gap-2 overflow-x-auto overscroll-x-contain p-1 [&>:first-child]:ml-auto [&>:last-child]:mr-auto">
                {images.map((image, index) => (
                  <button
                    key={image.MediaKey || index}
                    type="button"
                    aria-label={`Show photo ${index + 1}`}
                    aria-current={index === activeImage || undefined}
                    onClick={() => setActiveImage(index)}
                    className={`flex-shrink-0 ${
                      index === activeImage ? "ring-2 ring-[#397DCD]" : ""
                    }`}
                  >
                    <img
                      src={image.MediaURL}
                      alt=""
                      loading="lazy"
                      className="h-14 w-20 object-cover sm:h-16 sm:w-24"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PropertyDetailPage;
