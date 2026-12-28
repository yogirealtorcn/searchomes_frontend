export const PENDING_SEARCH_KEY = "searchhomes_pending_search";

export function setPendingSearchPath(path) {
  try {
    if (path) sessionStorage.setItem(PENDING_SEARCH_KEY, path);
    else sessionStorage.removeItem(PENDING_SEARCH_KEY);
  } catch {
    // ignore private-mode storage failures
  }
}

export function peekPendingSearchPath() {
  try {
    return sessionStorage.getItem(PENDING_SEARCH_KEY) || "";
  } catch {
    return "";
  }
}

/** Read + clear pending search path from sessionStorage. */
export function takePendingSearchPath() {
  try {
    const path = sessionStorage.getItem(PENDING_SEARCH_KEY);
    if (path) sessionStorage.removeItem(PENDING_SEARCH_KEY);
    return path || "";
  } catch {
    return "";
  }
}

/**
 * After signup flow finishes (full access OR last step Save),
 * go to the search the user started — never leave them stuck on home.
 */
export function redirectAfterSignup({ reloadIfEmpty = false } = {}) {
  const pendingPath = takePendingSearchPath();
  window.setTimeout(() => {
    if (pendingPath) {
      window.location.href = pendingPath;
    } else if (reloadIfEmpty) {
      window.location.reload();
    }
  }, 300);
}
