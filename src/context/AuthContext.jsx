import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import axios from "axios";
import { API_BASE_URL } from "../config";
import { getOrCreateBrowserId } from "../utils/browserId";
import {
  peekPendingSearchPath,
  redirectAfterSignup,
  setPendingSearchPath,
} from "../utils/pendingSearch";

const TOKEN_KEY = "searchhomes_user_token";

const cleanPlace = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [browserId] = useState(() => getOrCreateBrowserId());
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [loading, setLoading] = useState(true);
  const [signupOpen, setSignupOpen] = useState(false);
  /** Property the user tried to unlock when opening the form */
  const [unlockContext, setUnlockContext] = useState(null);
  const [firstVisit, setFirstVisit] = useState(true);

  const hasAccess = Boolean(user?.hasAccess);

  const persistSession = useCallback((nextToken, nextUser) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_KEY, nextToken);
      setToken(nextToken);
    }
    setUser(nextUser);
    setFirstVisit(false);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setUser(null);
  }, []);

  const resolveBrowser = useCallback(async () => {
    const id = getOrCreateBrowserId();
    try {
      const headers = { "X-Browser-Id": id };
      const stored = localStorage.getItem(TOKEN_KEY);
      if (stored) headers["X-User-Token"] = stored;

      const { data } = await axios.post(
        `${API_BASE_URL}/api/users/resolve`,
        { browserId: id },
        { headers }
      );

      if (data?.success && data.user) {
        if (data.token) {
          localStorage.setItem(TOKEN_KEY, data.token);
          setToken(data.token);
        }
        setUser(data.user);
        setFirstVisit(Boolean(data.firstVisit));
      } else {
        setUser(null);
        setFirstVisit(true);
      }
    } catch {
      setUser(null);
      setFirstVisit(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    resolveBrowser();
  }, [resolveBrowser]);

  /**
   * Open unlock form on listing pages.
   * Location line is city, province, and postal only.
   * @param {object | null} context
   */
  const openSignup = useCallback(
  (context = null) => {
    if (hasAccess) return;
    if (context && typeof context === "object") {
      // Unlocking a property: stay on this page, not an earlier unfinished search.
      setPendingSearchPath("");
      const city = cleanPlace(context.City || context.city);
      const province = cleanPlace(context.StateOrProvince || context.province);
      const postal = cleanPlace(context.PostalCode || context.postal);
      const county = cleanPlace(context.CountyOrParish || context.county);
      const street = cleanPlace(context.UnparsedAddress || context.address);
      const locality = [province, postal].filter(Boolean).join(" ");
      setUnlockContext({
        listingKey: context.listingKey || context.ListingKey || "",
        city,
        address:
          [street, county].filter(Boolean).join(", ") ||
          [city, locality].filter(Boolean).join(", "),
        listPrice: context.listPrice ?? context.ListPrice ?? null,
      });
    } else {
      setUnlockContext(null);
    }
    setSignupOpen(true);
  },
  [hasAccess]
);

  const closeSignup = useCallback(() => {
    setSignupOpen(false);
    setUnlockContext(null);
  }, []);

  const submitProgressive = useCallback(
    async (payload, listing = null) => {
      const id = getOrCreateBrowserId();
      const headers = { "X-Browser-Id": id };
      if (token) headers["X-User-Token"] = token;

      const body = {
        ...payload,
        browserId: id,
      };
      const listingKey =
        listing?.ListingKey || listing?.listingKey || unlockContext?.listingKey || "";
      if (listingKey) {
        const city = cleanPlace(
          listing?.City || listing?.city || unlockContext?.city
        );
        const province = cleanPlace(
          listing?.StateOrProvince || listing?.province || ""
        );
        const postal = cleanPlace(listing?.PostalCode || listing?.postal || "");
        const county = cleanPlace(
          listing?.CountyOrParish || listing?.county || ""
        );
        const street = cleanPlace(
          listing?.UnparsedAddress || listing?.address || ""
        );
        const locality = [province, postal].filter(Boolean).join(" ");
        body.unlockListingKey = listingKey;
        body.unlockMeta = {
          city: city || unlockContext?.city || "",
          address:
            [street, county].filter(Boolean).join(", ") ||
            [city, locality].filter(Boolean).join(", ") ||
            unlockContext?.address ||
            "",
          listPrice:
            listing?.ListPrice ?? listing?.listPrice ?? unlockContext?.listPrice ?? null,
        };
      }

      const { data } = await axios.post(
        `${API_BASE_URL}/api/users/progressive`,
        body,
        { headers }
      );

      if (!data?.success) {
        throw new Error(data?.message || "Signup failed");
      }

      persistSession(data.token, data.user);

      // Already on listing page — reload to reveal prices/addresses
      if (data.hasAccess) {
        setSignupOpen(false);
        setUnlockContext(null);
        if (peekPendingSearchPath()) {
          redirectAfterSignup();
        } else {
          window.setTimeout(() => {
            window.location.reload();
          }, 200);
        }
      }

      return data;
    },
    [persistSession, token, unlockContext]
  );

  const logout = useCallback(() => {
    clearSession();
    setFirstVisit(false);
  }, [clearSession]);

  const authHeaders = useMemo(() => {
    const headers = { "X-Browser-Id": browserId };
    if (token) headers["X-User-Token"] = token;
    return headers;
  }, [browserId, token]);

  const value = useMemo(
    () => ({
      browserId,
      user,
      token,
      loading,
      hasAccess,
      firstVisit,
      signupOpen,
      unlockContext,
      openSignup,
      closeSignup,
      submitProgressive,
      logout,
      refreshMe: resolveBrowser,
      authHeaders,
    }),
    [
      browserId,
      user,
      token,
      loading,
      hasAccess,
      firstVisit,
      signupOpen,
      unlockContext,
      openSignup,
      closeSignup,
      submitProgressive,
      logout,
      resolveBrowser,
      authHeaders,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
};
