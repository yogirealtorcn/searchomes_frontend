import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import PropTypes from "prop-types";

const PropertyShareMenu = ({ title = "Searchomes listing" }) => {
  const menuId = useId();
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const pageUrl = () => window.location.href;
  const shareText = () => `${title} ${pageUrl()}`.trim();

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl());
      setCopied(true);
    } catch {
      const input = document.createElement("input");
      input.value = pageUrl();
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
      setCopied(true);
    }
  };

  const shareWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(shareText())}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#d7dee6] bg-white px-3 text-sm font-semibold text-[#142333] hover:bg-[#f8fafc]"
      >
        <Share2 className="h-4 w-4 text-[#24558F]" aria-hidden="true" />
        Share
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 z-20 mt-2 w-48 rounded-xl border border-[#e4e9ef] bg-white p-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={copyLink}
            className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-[#142333] hover:bg-[#f8fafc]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-green-700" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4 text-[#24558F]" aria-hidden="true" />
            )}
            {copied ? "Link copied" : "Copy link"}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={shareWhatsApp}
            className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-[#142333] hover:bg-[#f8fafc]"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#25D366] text-[10px] font-bold text-white"
            >
              W
            </span>
            WhatsApp
          </button>
        </div>
      ) : null}
    </div>
  );
};

PropertyShareMenu.propTypes = {
  title: PropTypes.string,
};

export default PropertyShareMenu;
