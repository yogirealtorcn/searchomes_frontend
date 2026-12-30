const STATUS_LABELS = {
  new: "New",
  "sold conditional": "Sold Conditional",
  "sold conditional escape": "Sold Conditional",
  "leased conditional": "Leased Conditional",
  expired: "Expired",
  sold: "Sold",
  leased: "Leased",
  terminated: "Terminated",
  suspended: "Suspended",
  "price change": "Price Change",
  extension: "Extension",
  pending: "Pending",
};

const rawStatus = (property) =>
  String(property?.MlsStatus || property?.mlsStatus || "")
    .trim()
    .replace(/\s+/g, " ");

/** Card label for the MLS status, matching New, Sold Conditional, Expired, and Sold. */
export function listingStatusLabel(property) {
  const raw = rawStatus(property);
  if (!raw) return "";
  return STATUS_LABELS[raw.toLowerCase()] || raw;
}

/** True only for a fully sold listing. Sold Conditional stays gray. */
export function listingStatusIsSold(property) {
  return rawStatus(property).toLowerCase() === "sold";
}

/** Shared class list for the photo status badge. */
export function listingStatusClassName(property) {
  return listingStatusIsSold(property) ? "listing-status listing-status-sold" : "listing-status";
}
