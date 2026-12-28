import PropTypes from "prop-types";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { useDialog } from "../../hooks/useDialog";
import { trackListingPageChange, trackSearch } from "../../utils/trackEvent";

export const ListingToolbar = ({ children, onOpenFilters, filtersOpen = false }) => (
  <div className={onOpenFilters ? "listing-toolbar" : "listing-toolbar listing-toolbar-plain"}>
    {children}
    {onOpenFilters ? (
      <button
        type="button"
        onClick={onOpenFilters}
        aria-haspopup="dialog"
        aria-expanded={filtersOpen}
        aria-label="Open filters"
        className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[10px] border border-[#d7dee6] bg-white px-3.5 text-sm font-semibold text-[#142333] shadow-[0_1px_2px_rgba(20,35,51,0.06)] transition-colors hover:bg-[#f8fafc] md:hidden ${filtersOpen ? "invisible" : ""}`}
      >
        <SlidersHorizontal className="h-4 w-4 text-[#2864a5]" aria-hidden="true" />
        Filters
      </button>
    ) : null}
  </div>
);

export const FilterDrawer = ({ open, onClose, title = "Filters", subtitle, onReset, children }) => {
  const titleId = useId();
  const dialogRef = useDialog(open, onClose);

  useEffect(() => {
    if (!open) return undefined;
    const desktop = window.matchMedia("(min-width: 768px)");
    const onChange = (event) => {
      if (event.matches) onClose();
    };
    desktop.addEventListener("change", onChange);
    return () => desktop.removeEventListener("change", onChange);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] bg-black/50"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex h-full max-h-full w-[min(24rem,calc(100%-1.5rem))] flex-col overflow-hidden rounded-l-2xl bg-white pt-[env(safe-area-inset-top)] shadow-xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#e4e9ef] py-3 pl-4 pr-2">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold leading-6 text-[#142333]">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-sm leading-5 text-[#697586]">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="site-icon-button rounded-full text-[#142333] hover:bg-gray-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="filter-sheet-body min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
          {children}
        </div>
        <div className="flex shrink-0 gap-3 border-t border-[#e4e9ef] bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {onReset ? (
            <button type="button" onClick={onReset} className="site-button-secondary flex-1 rounded-[10px] text-[15px]">
              Reset
            </button>
          ) : null}
          <button type="button" onClick={onClose} className="site-button flex-[1.6] rounded-[10px] text-[15px]">
            Show results
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const ListingPagination = ({ page, hasMore, loading, onPrev, onNext }) => (
  <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-3">
    <button
      type="button"
      className="min-h-11 flex-1 rounded-lg bg-gray-200 px-4 py-2 font-medium text-gray-700 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:bg-gray-300"
      onClick={(event) => {
        trackListingPageChange(page, Math.max(page - 1, 1), { trigger: "previous" });
        onPrev?.(event);
      }}
      disabled={page === 1 || loading}
    >
      Previous
    </button>
    <button
      type="button"
      className="min-h-11 flex-1 rounded-lg bg-[#397DCD] px-4 py-2 font-medium text-white hover:bg-[#24558F] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
      onClick={(event) => {
        trackListingPageChange(page, page + 1, { trigger: "next" });
        onNext?.(event);
      }}
      disabled={!hasMore || loading}
    >
      Next
    </button>
  </nav>
);

export const ListingSkeletonGrid = ({ count = 10 }) => (
  <div className="listing-grid" role="status" aria-label="Loading listings">
    {Array.from({ length: count }).map((_, index) => (
      <div key={index} aria-hidden="true" className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="listing-photo w-full animate-pulse bg-gray-200" />
        <div className="space-y-3 p-4">
          <div className="h-5 w-1/2 animate-pulse rounded bg-gray-200" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-gray-200" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-gray-200" />
        </div>
      </div>
    ))}
  </div>
);

export const ListingState = ({
  tone = "empty",
  title,
  message,
  actionLabel,
  onAction,
  actionTo,
}) => {
  const isError = tone === "error";
  const Icon = isError ? AlertCircle : Search;
  return (
    <div
      role={isError ? "alert" : "status"}
      className="mx-auto my-6 flex max-w-md flex-col items-center rounded-xl border border-[#e4e9ef] bg-[#f8fafc] px-4 py-8 text-center"
    >
      <Icon className={`h-7 w-7 ${isError ? "text-red-600" : "text-[#2864a5]"}`} aria-hidden="true" />
      <p className="mt-3 break-words text-base font-semibold text-[#142333] [overflow-wrap:anywhere]">
        {title || (isError ? "We couldn't load these listings" : "No properties found")}
      </p>
      {message ? <p className="mt-1 break-words text-sm text-[#697586]">{message}</p> : null}
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction} className="site-button mt-4">
          {actionLabel}
        </button>
      ) : null}
      {actionLabel && actionTo ? (
        <Link to={actionTo} className="site-button mt-4">
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
};

/** Edits one query parameter on the current route and keeps the others. */
export const ListingSearchForm = ({
  value = "",
  param = "location",
  label = "Search location",
  placeholder = "City or neighbourhood",
  dropParams = [],
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const inputId = useId();
  const inputRef = useRef(null);
  const [draft, setDraft] = useState(value || "");

  useEffect(() => {
    setDraft(value || "");
  }, [value]);

  const apply = (next) => {
    const params = new URLSearchParams(location.search);
    dropParams.forEach((key) => params.delete(key));
    if (next) params.set(param, next);
    else params.delete(param);
    const search = params.toString();
    if (next) {
      trackSearch(next, {
        source: "listing_results",
        previousQuery: value || "",
        pendingPath: `${location.pathname}?${search}`,
      });
    }
    navigate({ pathname: location.pathname, search: search ? `?${search}` : "" });
  };

  return (
    <form
      role="search"
      className="listing-search mb-2"
      onSubmit={(event) => {
        event.preventDefault();
        inputRef.current?.blur();
        apply(draft.trim());
      }}
    >
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium text-[#142333]">
        {label}
      </label>
      <div className="flex items-center rounded-xl border border-[#d7dee6] bg-white p-1 shadow-[0_1px_2px_rgba(20,35,51,0.06)] transition-colors focus-within:border-[#397DCD] focus-within:ring-2 focus-within:ring-[#87BCFF]/40">
        <MapPin className="ml-2 h-4 w-4 shrink-0 text-[#697586]" aria-hidden="true" />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          enterKeyHint="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={placeholder}
          className="min-h-11 w-full min-w-0 flex-1 bg-transparent px-2 text-base text-[#142333] placeholder:text-[#8a96a6] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {draft || value ? (
          <button
            type="button"
            aria-label="Clear search"
            className="site-icon-button shrink-0 rounded-lg text-[#697586] hover:text-[#142333]"
            onClick={() => {
              setDraft("");
              if (value) apply("");
              inputRef.current?.focus();
            }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="submit"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#397DCD] px-3 text-sm font-semibold text-white transition-colors hover:bg-[#24558F] sm:px-4"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span className="max-[359px]:sr-only">Search</span>
        </button>
      </div>
    </form>
  );
};

ListingToolbar.propTypes = {
  children: PropTypes.node,
  onOpenFilters: PropTypes.func,
  filtersOpen: PropTypes.bool,
};

FilterDrawer.propTypes = {
  open: PropTypes.bool,
  onClose: PropTypes.func,
  title: PropTypes.string,
  subtitle: PropTypes.string,
  onReset: PropTypes.func,
  children: PropTypes.node,
};

ListingPagination.propTypes = {
  page: PropTypes.number,
  hasMore: PropTypes.bool,
  loading: PropTypes.bool,
  onPrev: PropTypes.func,
  onNext: PropTypes.func,
};

ListingSkeletonGrid.propTypes = {
  count: PropTypes.number,
};

ListingState.propTypes = {
  tone: PropTypes.string,
  title: PropTypes.string,
  message: PropTypes.node,
  actionLabel: PropTypes.string,
  onAction: PropTypes.func,
  actionTo: PropTypes.string,
};

ListingSearchForm.propTypes = {
  value: PropTypes.string,
  param: PropTypes.string,
  label: PropTypes.string,
  placeholder: PropTypes.string,
  dropParams: PropTypes.arrayOf(PropTypes.string),
};
