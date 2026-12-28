import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { API_BASE_URL } from "../../config";
import { useAuth } from "../../context/AuthContext";
import { authFetch } from "../../utils/authFetch";
import { trackEvent } from "../../utils/trackEvent";
import InterestToast from "./InterestToast";

const REQUEST_TIMEOUT_MS = 15000;

const interestToastId = (listingKey, tone) =>
  `property-interest-${tone}-${listingKey}`;

const showInterestToast = ({ listingKey, tone, title, body, autoClose }) => {
  toast(
    ({ closeToast }) => (
      <InterestToast
        title={title}
        body={body}
        tone={tone}
        closeToast={closeToast}
      />
    ),
    {
      toastId: interestToastId(listingKey, tone),
      position: "bottom-right",
      autoClose,
      type: tone === "error" ? "error" : "success",
      hideProgressBar: false,
      closeOnClick: false,
      pauseOnHover: true,
      pauseOnFocusLoss: true,
      draggable: false,
      closeButton: false,
      icon: false,
      className: "interest-toastify",
    }
  );
};

const fetchWithTimeout = async (url, options = {}) => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await authFetch(url, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
};

const InterestedButton = ({ property }) => {
  const { hasAccess, openSignup } = useAuth();
  const listingKey = property?.ListingKey || "";
  const [status, setStatus] = useState("idle");
  const currentKey = useRef(listingKey);
  const requestId = useRef(0);
  const inFlight = useRef(false);
  currentKey.current = listingKey;

  useEffect(() => {
    setStatus("idle");
    if (!listingKey || !hasAccess) return undefined;

    let cancelled = false;
    fetchWithTimeout(
      `${API_BASE_URL}/api/property-interest/${encodeURIComponent(listingKey)}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data?.interested) {
          setStatus("sent");
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [listingKey, hasAccess]);

  const reconcileSavedInterest = async (key) => {
    try {
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/api/property-interest/${encodeURIComponent(key)}`
      );
      const data = await res.json().catch(() => ({}));
      return Boolean(data?.interested || data?.saved);
    } catch {
      return false;
    }
  };

  const handleInterest = async () => {
    if (!listingKey || inFlight.current || status === "sending" || status === "sent") return;
    if (!hasAccess) {
      openSignup(property);
      return;
    }

    const submittedKey = listingKey;
    const submittedRequest = requestId.current + 1;
    requestId.current = submittedRequest;
    inFlight.current = true;
    setStatus("sending");

    const stillCurrent = () =>
      currentKey.current === submittedKey && requestId.current === submittedRequest;

    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/api/property-interest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingKey: submittedKey }),
      });
      const data = await res.json().catch(() => ({}));
      const saved = Boolean(data?.saved || (res.ok && data?.success));

      if (!saved) {
        throw new Error(data?.message || "Unable to send your interest");
      }

      trackEvent("property_interest", { listingKey: submittedKey });
      if (!stillCurrent()) return;
      setStatus("sent");
      if (!data?.alreadySubmitted) {
        showInterestToast({
          listingKey: submittedKey,
          tone: "success",
          title: "Interest received",
          body: "We’ve received your interest in this property.",
          autoClose: 5000,
        });
      }
    } catch {
      const saved = await reconcileSavedInterest(submittedKey);
      if (!stillCurrent()) return;
      if (saved) {
        setStatus("sent");
        showInterestToast({
          listingKey: submittedKey,
          tone: "success",
          title: "Interest received",
          body: "We’ve received your interest in this property.",
          autoClose: 5000,
        });
        return;
      }
      setStatus("idle");
      showInterestToast({
        listingKey: submittedKey,
        tone: "error",
        title: "Couldn’t send interest",
        body: "We couldn’t send your interest. Please try again.",
        autoClose: 8000,
      });
    } finally {
      inFlight.current = false;
    }
  };

  if (!listingKey) return null;

  return (
    <button
      type="button"
      onClick={handleInterest}
      disabled={status === "sending" || status === "sent"}
      aria-busy={status === "sending"}
      className={`min-h-11 whitespace-nowrap rounded-lg px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-default ${status === "sent" ? "bg-[#24558F]" : "bg-[#397DCD] hover:bg-[#2f6bb3] disabled:opacity-60"}`}
    >
      {status === "sending"
        ? "Sending..."
        : status === "sent"
          ? "Interest sent"
          : "Interested"}
    </button>
  );
};

InterestedButton.propTypes = {
  property: PropTypes.shape({
    ListingKey: PropTypes.string,
  }),
};

export default InterestedButton;
