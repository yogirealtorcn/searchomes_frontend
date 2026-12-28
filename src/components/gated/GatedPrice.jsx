import React from "react";
import { Lock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

/**
 * Shows real price when unlocked.
 * When gated: blurred placeholder + Unlock control (opens signup on listing pages).
 */
const GatedPrice = ({ price, listingKey, property, className = "" }) => {
  const { hasAccess, openSignup } = useAuth();

  if (hasAccess && (price || price === 0)) {
    return (
      <span className={className}>
        {typeof price === "number" ? `$${price.toLocaleString()}` : price}
      </span>
    );
  }

  if (hasAccess) {
    return (
      <span aria-hidden="true" className={`select-none blur-[6px] filter ${className}`}>
        $650,000
      </span>
    );
  }

  const handleUnlock = (e) => {
    e.preventDefault();
    e.stopPropagation();
    openSignup(property || { listingKey, ListPrice: price });
  };

  return (
    <button
      type="button"
      onClick={handleUnlock}
      className={`group inline-flex flex-col items-start gap-1 text-left ${className}`}
      title="Unlock to view price"
    >
      <span aria-hidden="true" className="select-none blur-[6px] filter pointer-events-none">
        $650,000
      </span>
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#24558F] group-hover:underline">
        <Lock className="h-3 w-3" strokeWidth={2.5} />
        Unlock price
      </span>
    </button>
  );
};

export default GatedPrice;
