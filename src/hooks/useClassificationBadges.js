import { useEffect, useState } from "react";
import { API_BASE_URL } from "../config";
import { authFetch } from "../utils/authFetch";

/**
 * Batch-fetch public classification badges for listing keys.
 * Avoids one request per card.
 */
export function useClassificationBadges(listingKeys = []) {
  const [badges, setBadges] = useState({});

  useEffect(() => {
    const keys = [...new Set(listingKeys.filter(Boolean))];
    if (!keys.length) {
      setBadges({});
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const res = await authFetch(`${API_BASE_URL}/api/classifications/check`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listingKeys: keys.slice(0, 100) }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.success) {
          setBadges(data.badges || {});
        }
      } catch {
        // Non-blocking — badges are optional enrichment
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [listingKeys.join("|")]);

  return badges;
}

export default useClassificationBadges;
