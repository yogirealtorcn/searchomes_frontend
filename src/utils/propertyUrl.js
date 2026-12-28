const slugify = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * /property/W12399092-heart-lake-brampton
 * Uses neighbourhood + city only. Never add the street address here: it is
 * locked until signup and URLs are public.
 */
export function propertyPath(property) {
  const key = String(property?.ListingKey || property?.listingKey || "");
  // "1023 - BE Beaty" -> "BE Beaty", "Toronto C07" -> "Toronto"
  const region = slugify(
    String(property?.CityRegion || property?.cityRegion || "").replace(/^\d+\s*-\s*/, "")
  );
  const city = slugify(
    String(property?.City || property?.city || "").replace(/^(Toronto)\s+[CEW]\d{2}$/i, "$1")
  );
  const place = [region, region === city ? "" : city].filter(Boolean).join("-");
  return `/property/${encodeURIComponent(key)}${place ? `-${place}` : ""}`;
}

/** MLS numbers have no hyphen, so the ID is everything before the first one. */
export function listingKeyFromSlug(slug) {
  return String(slug || "").split("-")[0];
}
