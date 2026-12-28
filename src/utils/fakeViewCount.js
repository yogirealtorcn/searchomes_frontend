export const MS_PER_DAY = 86400000;
export const MS_PER_HOUR = 3600000;
const MS_PER_MIN = 60000;
const TARGET_DAY = 90;

/** FNV-1a 32-bit — stable across sessions */
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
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

function firstHourViews(key) {
  return 80 + (hashString(`${key}:hour`) % 21); // 80–100
}

function dayOneViews(key) {
  return 500 + (hashString(`${key}:day1`) % 501); // 500–1000
}

/**
 * Simulated views stay hidden until the listing is 1 hour old.
 * After that the count rises by the hour and lands on a stable
 * 500–1000 total at 1 day. The listing key keeps the curve stable.
 */
export function getFakeViewCount(listingKey, listedAt, now = Date.now()) {
  if (listingKey == null || listingKey === "") return null;

  const listedMs = listedAt != null ? new Date(listedAt).getTime() : NaN;
  if (!Number.isFinite(listedMs)) return null;

  const ageMs = now - listedMs;
  if (ageMs < MS_PER_HOUR || !Number.isFinite(ageMs)) return null;
  const key = String(listingKey);
  const dayOne = dayOneViews(key);

  if (ageMs < MS_PER_DAY) {
    const hours = Math.floor(ageMs / MS_PER_HOUR); // 1..23
    const start = firstHourViews(key);
    const progress = (hours - 1) / 23;
    return start + Math.floor((dayOne - start) * progress);
  }

  const days = Math.floor(ageMs / MS_PER_DAY);
  if (days === 1) return dayOne;
  const target = 8000 + (hashString(`${key}:target`) % 1001);
  const dailyRate = (target - dayOne) / (TARGET_DAY - 1);
  // The offset stays smaller than the minimum daily gain, so the count cannot fall.
  const offset = days === TARGET_DAY ? 0 : (hashString(`${days}:d:${key}`) % 41) - 20;
  return dayOne + Math.round((days - 1) * dailyRate) + offset;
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

const SEARCH_VISITOR_EPOCH = Date.UTC(2026, 11, 28);
const SEARCH_VISITOR_BASES = {
  brampton: 30000,
  mississauga: 16000,
  missi: 16000,
  oakville: 10000,
};

function normalizePlace(place) {
  return String(place || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * Stable search-strip visitor count for a city or neighbourhood.
 * Named cities start at the agreed figures and only grow. Other places
 * stay in a similar range so the same location always shows the same number.
 */
export function getFakeSearchVisitorCount(place) {
  const key = normalizePlace(place);
  if (!key) return null;

  const named = SEARCH_VISITOR_BASES[key];
  const base =
    named ??
    4000 + (hashString(`search-visitors:${key}`) % 21000); // 4,000–24,999

  const days = Math.max(
    0,
    Math.floor((Date.now() - SEARCH_VISITOR_EPOCH) / MS_PER_DAY)
  );
  const daily = 18 + (hashString(`search-visitors-day:${key}`) % 23); // 18–40
  return base + days * daily;
}

export function formatSearchVisitorCount(count) {
  if (!Number.isFinite(count) || count < 1000) return String(count || 0);
  return `${Math.floor(count / 1000)}k+`;
}

const SITE_SEED = "searchhomes-site-viewers";
const SITE_EPOCH = Date.UTC(2024, 0, 1);
const SITE_BASE = 900_000;

/** Site-wide Hero pill — grows daily, never shrinks. */
export function getSiteViewerCount() {
  const elapsed = Date.now() - SITE_EPOCH;
  const days = Math.floor(elapsed / MS_PER_DAY);
  let total = SITE_BASE;
  for (let day = 1; day <= days; day += 1) {
    total += 75 + (hashString(`${SITE_SEED}:d:${day}`) % 76);
  }
  return total + partialDayViews(SITE_SEED, elapsed % MS_PER_DAY);
}
