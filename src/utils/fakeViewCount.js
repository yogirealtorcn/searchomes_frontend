export const MS_PER_DAY = 86400000;
const MS_PER_HOUR = 3600000;
const MS_PER_MIN = 60000;

const MIN_DAILY = 75;
const DAILY_SPAN = 76; // 75..150 inclusive

/** FNV-1a 32-bit — stable across sessions */
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function dailyBucket(key, dayIndex) {
  // Mix the day before the listing key for varied increments. Preserve the hero's seed.
  const seed = key === SITE_SEED ? `${key}:d:${dayIndex}` : `${dayIndex}:d:${key}`;
  return MIN_DAILY + (hashString(seed) % DAILY_SPAN);
}

/**
 * Partial-day growth for the site-wide hero only.
 * Always < 75 so a completed day bucket stays higher.
 * Monotonic: minutes ≤ ~18, hours ~18–74 as time grows.
 */
function partialDayViews(key, remMs) {
  if (remMs <= 0) return 0;

  // Under 1 hour → minutes band (matches "X m ago")
  if (remMs < MS_PER_HOUR) {
    const minutes = Math.max(1, Math.floor(remMs / MS_PER_MIN));
    const minuteBase = 3 + (hashString(`${key}:minbase`) % 4); // 3–6
    // Grows slowly with minutes; cap 18 (below hour band start)
    return Math.min(18, minuteBase + Math.floor(minutes / 3));
  }

  // 1–23 hours → hours band (matches "X hr ago")
  const hours = Math.max(1, Math.floor(remMs / MS_PER_HOUR)); // 1..23
  const hourBase = 18 + (hashString(`${key}:hourbase`) % 8); // 18–25
  const perHour = 2 + (hashString(`${key}:perhour`) % 2); // 2–3
  const jitter = hashString(`${key}:h:${hours}`) % 3; // 0–2
  return Math.min(74, hourBase + (hours - 1) * perHour + jitter);
}

/**
 * Each completed listing day contributes a stable 75–150 simulated views.
 * All visitors see the same daily total, including after a refresh.
 */
export function getFakeViewCount(listingKey, listedAt) {
  if (listingKey == null || listingKey === "") return null;

  const listedMs = listedAt != null ? new Date(listedAt).getTime() : NaN;
  if (!Number.isFinite(listedMs)) return null;

  const ageMs = Math.max(0, Date.now() - listedMs);
  const key = String(listingKey);

  const fullDays = Math.floor(ageMs / MS_PER_DAY);
  if (fullDays < 1) return null;

  let views = 0;
  for (let d = 1; d <= fullDays; d += 1) {
    views += dailyBucket(key, d);
  }

  return views;
}

// The badge and simulated views both measure time since the last MLS update.
// Manual off-market properties use their creation date.
export function getListingTimestamp(property) {
  if (!property) return null;
  for (const value of [
    property.ModificationTimestamp,
    property.modificationTimestamp,
    property.OriginalEntryTimestamp,
    property.ListingContractDate,
    property.createdAt,
    property.updatedAt,
  ]) {
    if (!value) continue;
    const date = new Date(value);
    if (Number.isFinite(date.getTime())) return date.toISOString();
  }
  return null;
}

const SITE_SEED = "searchhomes-site-viewers";
const SITE_EPOCH = Date.UTC(2024, 0, 1);
const SITE_BASE = 900_000;

/** Site-wide Hero pill — grows daily, never shrinks. */
export function getSiteViewerCount() {
  const grown = getFakeViewCount(SITE_SEED, SITE_EPOCH);
  const partial = partialDayViews(SITE_SEED, (Date.now() - SITE_EPOCH) % MS_PER_DAY);
  return SITE_BASE + (grown || 0) + partial;
}
