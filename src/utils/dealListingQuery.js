const DEFAULTS = { propertyType: "Residential", status: "Active" };

export function buildDealListingPath(listingPath, {
  location = "",
  propertyType = DEFAULTS.propertyType,
  status = DEFAULTS.status,
  minPrice = "",
  maxPrice = "",
  hasAccess = false,
} = {}) {
  const params = new URLSearchParams();
  const place = String(location || "").trim();
  if (place && place !== "All Ontario") params.set("location", place);
  if (propertyType && propertyType !== DEFAULTS.propertyType) {
    params.set("propertyType", propertyType);
  }
  if (status && status !== DEFAULTS.status) params.set("status", status);
  if (hasAccess && minPrice) params.set("minPrice", minPrice);
  if (hasAccess && maxPrice) params.set("maxPrice", maxPrice);
  const query = params.toString();
  return query ? `${listingPath}?${query}` : listingPath;
}
