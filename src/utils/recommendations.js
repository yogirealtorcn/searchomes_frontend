export const RECOMMENDATION_LIMIT = 8;

const DIRECTIONS = [
  "East",
  "West",
  "North",
  "South",
  "Northeast",
  "Northwest",
  "Southeast",
  "Southwest",
];

const quote = (value) => `'${String(value ?? "").replace(/'/g, "''")}'`;
const anyOf = (field, values) =>
  `(${values.map((value) => `${field} eq ${quote(value)}`).join(" or ")})`;

/** "Heart Lake West" -> "Heart Lake" */
export function baseRegion(region, city = "") {
  const name = String(region || "").trim();
  const match = name.match(new RegExp(`^(.+?)\\s+(${DIRECTIONS.join("|")})$`, "i"));
  if (!match) return name;
  const base = match[1].trim();
  return base.toLowerCase() === String(city || "").trim().toLowerCase() ? name : base;
}

function regionGroup(region, city) {
  const base = baseRegion(region, city);
  if (base.toLowerCase() === String(city || "").trim().toLowerCase()) return [region];
  return [...new Set([region, base, ...DIRECTIONS.map((d) => `${base} ${d}`)])];
}

const typeOf = (item) => String(item?.PropertySubType || item?.BoardPropertyType || "").trim();

function typeFamily(type) {
  const value = type.toLowerCase();
  if (!value) return "";
  if (/land/.test(value)) return "land";
  if (/townhouse|row/.test(value)) return "townhouse";
  if (/semi|^link$/.test(value)) return "semi";
  if (/detached/.test(value)) return "detached";
  if (/apartment|condo/.test(value)) return "condo";
  if (/plex/.test(value)) return "multiplex";
  return value;
}

const isResidential = (item) => /^residential/i.test(String(item?.PropertyType || ""));

const normalize = (value) => String(value ?? "").trim().toLowerCase();
const isCommercial = (item) => /office|commercial/i.test(item.propertyType);
const isRental = (item) => /rent|lease/i.test(item.availability);

// Use the MLS ranking fields for the locally supplied off-market inventory.
const offMarketFields = (item) => ({
  CityRegion: normalize(item.area),
  PropertySubType: normalize(item.propertyType),
});

export function offMarketRecommendations(property, listings) {
  const city = normalize(property.city);
  const subject = offMarketFields(property);
  const { CityRegion: area, PropertySubType: type } = subject;
  if (!area && !city) return [];

  const regions = new Set(area ? regionGroup(area, city).map(normalize) : []);
  const seen = new Set([property.id]);
  const matches = [];
  for (const item of listings) {
    if (!item?.id || seen.has(item.id) || item.published === false) continue;
    if (city && normalize(item.city) !== city) continue;
    if (/\b(sold|terminated|expired|cancelled|canceled|withdrawn|leased|rented|unavailable|not available)\b/i.test(item.availability)) continue;
    if (isRental(item) !== isRental(property) || isCommercial(item) !== isCommercial(property)) continue;

    const candidate = offMarketFields(item);
    const inArea = regions.has(candidate.CityRegion);
    const sameType = type && candidate.PropertySubType === type;
    // Outside the neighbourhood, MLS only expands to the exact type in the same city.
    if (!inArea && !(city && sameType)) continue;
    if (!sameType && (typeFamily(type) === "land" || typeFamily(candidate.PropertySubType) === "land")) continue;

    seen.add(item.id);
    matches.push({ item, inArea, rank: score(subject, candidate) });
  }
  return matches
    .sort((a, b) => Number(b.inArea) - Number(a.inArea) || b.rank - a.rank)
    .slice(0, RECOMMENDATION_LIMIT)
    .map(({ item }) => item);
}

function score(item, candidate) {
  const type = typeOf(item);
  const other = typeOf(candidate);
  let points = 0;
  if (type && other === type) points += 4;
  else if (type && typeFamily(other) === typeFamily(type)) points += 2;
  if (item.CityRegion && candidate.CityRegion === item.CityRegion) points += 1;
  return points;
}

/**
 * Finds up to 8 active listings near this one. Closest matches come first:
 * same type nearby, then related types nearby, then the same type city-wide.
 */
export async function findRecommendations(item, fetchListings) {
  const region = item.CityRegion || "";
  const city = item.City || "";
  if (!region && !city) return [];

  const base = [
    `ListingKey ne ${quote(item.ListingKey)}`,
    `StandardStatus eq 'Active'`,
    item.TransactionType ? `TransactionType eq ${quote(item.TransactionType)}` : null,
    city ? `City eq ${quote(city)}` : null,
  ].filter(Boolean);

  const typeField = item.PropertySubType ? "PropertySubType" : item.BoardPropertyType ? "BoardPropertyType" : "";
  const sameType = typeField ? `${typeField} eq ${quote(item[typeField])}` : null;
  const area = region ? anyOf("CityRegion", regionGroup(region, city)) : null;

  const steps = [];
  if (area && sameType) steps.push([area, sameType]);
  if (area && typeFamily(typeOf(item)) !== "land") {
    if (isResidential(item)) {
      steps.push([area, `startswith(PropertyType, 'Residential')`, `not contains(PropertySubType, 'Land')`]);
    } else if (item.PropertyType) {
      steps.push([area, `PropertyType eq ${quote(item.PropertyType)}`]);
    }
  }
  if (city && sameType) steps.push([sameType]);

  const results = [];
  const seen = new Set([item.ListingKey]);
  for (const step of steps) {
    if (results.length >= RECOMMENDATION_LIMIT) break;
    const filter = [...base, ...step].join(" and ");
    const top = step.includes(sameType) ? RECOMMENDATION_LIMIT * 2 : 40;
    const batch = await fetchListings(filter, top);
    const ranked = batch
      .filter((candidate) => candidate?.ListingKey && !seen.has(candidate.ListingKey))
      .sort((a, b) => score(item, b) - score(item, a));
    for (const candidate of ranked) {
      if (results.length >= RECOMMENDATION_LIMIT) break;
      seen.add(candidate.ListingKey);
      results.push(candidate);
    }
  }
  return results;
}

export function recommendationSummary(item, recommendations) {
  const type = typeOf(item) || "Homes";
  const area = item.CityRegion ? baseRegion(item.CityRegion, item.City) : item.City || "this area";
  const sameType = recommendations.every((rec) => typeOf(rec) === type);
  const sameArea =
    !item.CityRegion ||
    recommendations.every((rec) => baseRegion(rec.CityRegion, rec.City) === area);
  const label = sameType ? type : isResidential(item) ? "Homes" : "Listings";
  return `${label} in ${sameArea ? area : item.City || area}`;
}
