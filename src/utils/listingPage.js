/**
 * A listing page can be shorter than the requested size when hidden homes are
 * removed. Keep loading until a page comes back empty.
 */
export function listingPageHasMore(receivedCount) {
  return Number(receivedCount) > 0;
}
