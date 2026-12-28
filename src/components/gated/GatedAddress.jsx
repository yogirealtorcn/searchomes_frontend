import React from "react";
import { Lock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const cleanPart = (value) => {
  if (value == null) return "";
  return String(value).replace(/\s+/g, " ").trim();
};

const normalize = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

const joinParts = (parts) => {
  const result = [];
  const pieces = parts
    .map(cleanPart)
    .filter(Boolean)
    .flatMap((part) => part.split(",").map(cleanPart).filter(Boolean));
  for (const part of pieces) {
    const key = normalize(part);
    const existing = result.join(", ");
    const segments = existing.split(",").map((segment) => normalize(segment.trim()));
    const repeated =
      segments.includes(key) ||
      (key.length > 3 && normalize(existing).includes(key) && /^[a-z]\d[a-z]\d[a-z]\d$/.test(key));
    if (!repeated) result.push(part);
  }
  return result.join(", ");
};

const listingIsGated = (property) => property?.listingAccess === "gated";

/**
 * Full address when unlocked.
 * When gated: blurred address line + Unlock CTA.
 */
const GatedAddress = ({
  address,
  publicAddress,
  county,
  listingKey,
  property,
  className = "",
}) => {
  const { hasAccess, openSignup } = useAuth();
  const gatedListing = listingIsGated(property);

  if (hasAccess && !gatedListing) {
    const full = joinParts([address, county]);
    return <p className={className}>{full || "Address unavailable"}</p>;
  }

  const publicPart = cleanPart(publicAddress || address);
  const countyPart = cleanPart(county);
  const visibleLine =
    countyPart && publicPart && !publicPart.includes(countyPart)
      ? joinParts([publicPart, countyPart])
      : publicPart || countyPart || "786 KINGS HWY";

  if (hasAccess) {
    return (
      <span aria-hidden="true" className={`block select-none blur-[6px] filter ${className}`}>
        {visibleLine}
      </span>
    );
  }

  const handleUnlock = (e) => {
    e.preventDefault();
    e.stopPropagation();
    openSignup(
      property || {
        listingKey,
        UnparsedAddress: address,
        publicAddress,
        CountyOrParish: county,
      }
    );
  };

  return (
    <button
      type="button"
      onClick={handleUnlock}
      className={`group block w-full text-left ${className}`}
      title="Unlock to view full address"
    >
      <span aria-hidden="true" className="block select-none blur-[6px] filter pointer-events-none">
        {visibleLine}
      </span>
      <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#24558F] group-hover:underline">
        <Lock className="h-3 w-3" strokeWidth={2.5} />
        Unlock address
      </span>
    </button>
  );
};

export default GatedAddress;
