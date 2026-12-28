import React from "react";

const STYLES = {
  power_of_sale: "bg-red-600 text-white",
  estate: "bg-blue-600 text-white",
  off_market: "bg-[#24558F] text-white",
};

const LABELS = {
  power_of_sale: "Power of Sale",
  estate: "Estate Sale",
  off_market: "Off-Market",
};

/**
 * Category badge for listing cards. Red = Power of Sale, Blue = Estate Sale.
 */
const ClassificationBadge = ({ category, label, className = "" }) => {
  if (!category || !STYLES[category]) return null;
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold tracking-wide ${STYLES[category]} ${className}`}
    >
      {label || LABELS[category]}
    </span>
  );
};

export default ClassificationBadge;
