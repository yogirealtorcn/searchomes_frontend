import { useEffect } from "react";
import { useAuth } from "../context/AuthContext";

const SEARCH_SIGNUP_KEY = "searchhomes_prompt_signup";

/** Search leaves the landing page first; the listing page then asks for signup. */
export function markSearchSignup() {
  try {
    sessionStorage.setItem(SEARCH_SIGNUP_KEY, "1");
  } catch {
    // ignore private-mode storage failures
  }
}

function takeSearchSignup() {
  try {
    const pending = sessionStorage.getItem(SEARCH_SIGNUP_KEY) === "1";
    sessionStorage.removeItem(SEARCH_SIGNUP_KEY);
    return pending;
  } catch {
    return false;
  }
}

/**
 * Open the signup form on the listing page after a landing-page search.
 * Direct visits to the listing page do not open it.
 */
export function usePromptSignupAfterSearch() {
  const { hasAccess, loading, openSignup } = useAuth();

  useEffect(() => {
    if (loading || hasAccess) return;
    if (takeSearchSignup()) openSignup();
  }, [loading, hasAccess, openSignup]);
}

export default usePromptSignupAfterSearch;
