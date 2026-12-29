import assert from "node:assert/strict";
import test from "node:test";
import {
  getFakeViewCount,
  getListingTimestamp,
  getSiteViewerCount,
  MS_PER_DAY,
  MS_PER_HOUR,
} from "../src/utils/fakeViewCount.js";

const start = Date.parse("2026-12-26T05:20:17Z");
const at = (key, elapsed) => getFakeViewCount(key, start, start + elapsed);

test("view counts start at 1 hour and vary around the first day", () => {
  const dayOne = new Set();
  for (let i = 0; i < 1000; i += 1) {
    const key = `W${i}`;
    assert.equal(at(key, 0), null);
    assert.equal(at(key, MS_PER_HOUR - 1), null);
    const firstHour = at(key, MS_PER_HOUR);
    assert.ok(firstHour >= 80 && firstHour <= 100);
    const endOfDay = at(key, MS_PER_DAY);
    assert.ok(endOfDay >= 500 && endOfDay <= 1000);
    assert.equal(at(key, 2 * MS_PER_DAY - 1), endOfDay);
    assert.ok(at(key, 23 * MS_PER_HOUR) <= endOfDay);
    const target = at(key, 90 * MS_PER_DAY);
    assert.ok(target >= 8000 && target <= 9000);
    assert.equal(at(key, 91 * MS_PER_DAY - 1), target);
    dayOne.add(endOfDay);
  }
  assert.ok(dayOne.size > 1);
});

test("totals are stable on refresh and never fall as a listing ages", () => {
  for (let i = 0; i < 100; i += 1) {
    const key = `X${i}`;
    let previous = 0;
    for (let age = MS_PER_HOUR; age <= 365 * MS_PER_DAY; age += age < MS_PER_DAY ? MS_PER_HOUR : MS_PER_DAY) {
      const count = at(key, age);
      assert.ok(Number.isInteger(count) && count >= previous);
      assert.equal(at(key, age), count);
      previous = count;
    }
  }
});

test("site viewer count starts near 8.5 lakh and grows about 500 per day", () => {
  const epoch = Date.UTC(2026, 11, 29);
  const day0 = getSiteViewerCount(epoch);
  assert.equal(day0, 850_000);
  assert.equal(getSiteViewerCount(epoch + MS_PER_DAY - 1), day0);
  const day1 = getSiteViewerCount(epoch + MS_PER_DAY);
  assert.ok(day1 - day0 >= 475 && day1 - day0 <= 525);
  const day10 = getSiteViewerCount(epoch + 10 * MS_PER_DAY);
  assert.ok(day10 > day1);
  assert.equal(getSiteViewerCount(epoch + 10 * MS_PER_DAY), day10);
});

test("uses the card's MLS update time or the off-market creation time", () => {
  const timestamp = new Date(start).toISOString();
  assert.equal(getListingTimestamp({
    ModificationTimestamp: timestamp,
    ListingContractDate: "2026-09-24",
  }), timestamp);
  assert.equal(getListingTimestamp({ createdAt: timestamp }), timestamp);
  assert.equal(getFakeViewCount(null, timestamp, start), null);
  assert.equal(getFakeViewCount("W1", "invalid", start), null);
  assert.equal(at("W1", -1), null);
});
