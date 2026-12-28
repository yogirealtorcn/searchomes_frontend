import { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ListingState } from "../properties/ListingResults";

const controlClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#d7dee6] bg-white text-[#142333] shadow-[0_1px_2px_rgba(20,35,51,0.06)] transition-colors hover:border-[#b7c3d0] hover:bg-[#f8fafc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2864a5] disabled:cursor-not-allowed disabled:opacity-40";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const headingId = (title) => `${title.replace(/\s+/g, "-").toLowerCase()}-heading`;

const DealListingSection = ({
  title,
  description,
  viewAllTo,
  listings,
  loading,
  emptyMessage,
  error = false,
  onRetry,
  renderCard,
}) => {
  const trackRef = useRef(null);
  const [canScroll, setCanScroll] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);
  const [rangeLabel, setRangeLabel] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const updateBounds = useCallback(() => {
    const track = trackRef.current;
    if (!track) {
      setCanScroll(false);
      setAtStart(true);
      setAtEnd(true);
      setRangeLabel("");
      return;
    }

    const slides = Array.from(track.querySelectorAll(".deal-listing-slide"));
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const overflow = maxScroll > 2;
    setCanScroll(overflow);
    setAtStart(track.scrollLeft <= 2);
    setAtEnd(!overflow || track.scrollLeft >= maxScroll - 2);

    if (!slides.length) {
      setRangeLabel("");
      return;
    }

    const trackBox = track.getBoundingClientRect();
    let first = -1;
    let last = -1;
    slides.forEach((slide, index) => {
      const box = slide.getBoundingClientRect();
      const visible = box.right > trackBox.left + 8 && box.left < trackBox.right - 8;
      if (!visible) return;
      if (first < 0) first = index;
      last = index;
    });
    if (first < 0) {
      first = 0;
      last = 0;
    }
    setActiveIndex(overflow && track.scrollLeft >= maxScroll - 2 ? slides.length - 1 : first);
    first += 1;
    last += 1;
    setRangeLabel(
      first === last
        ? `${title}: property ${first} of ${slides.length}`
        : `${title}: properties ${first} to ${last} of ${slides.length}`
    );
  }, [title]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    updateBounds();
    const onScroll = () => updateBounds();
    track.addEventListener("scroll", onScroll, { passive: true });

    const observer = new ResizeObserver(() => updateBounds());
    observer.observe(track);
    Array.from(track.children).forEach((child) => observer.observe(child));
    window.addEventListener("resize", updateBounds);

    return () => {
      track.removeEventListener("scroll", onScroll);
      observer.disconnect();
      window.removeEventListener("resize", updateBounds);
    };
  }, [listings, loading, updateBounds]);

  const visibleCount = (track) => {
    const card = track.querySelector("[data-deal-card]");
    if (!card) return 1;
    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
    const width = card.getBoundingClientRect().width + gap;
    if (!width) return 1;
    return Math.max(1, Math.round((track.clientWidth + gap) / width));
  };

  const scrollByGroup = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector("[data-deal-card]");
    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
    const cardWidth = card ? card.getBoundingClientRect().width : track.clientWidth;
    const step = visibleCount(track) * (cardWidth + gap);
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    const next = Math.min(maxScroll, Math.max(0, track.scrollLeft + direction * step));
    track.scrollTo({
      left: next,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const scrollFocusedCardIntoView = (event) => {
    const track = trackRef.current;
    const card = event.target.closest(".deal-listing-slide");
    if (!track || !card || !track.contains(card)) return;
    card.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const id = headingId(title);
  const showControls = !loading && listings.length > 0;

  const arrow = (direction) => {
    const isPrev = direction < 0;
    const disabled = !canScroll || (isPrev ? atStart : atEnd);
    return (
      <button
        type="button"
        className={`${controlClass} ${canScroll ? "" : "hidden"}`}
        aria-label={`${isPrev ? "Previous" : "Next"} ${title} listings`}
        disabled={disabled}
        onClick={() => scrollByGroup(direction)}
      >
        {isPrev ? (
          <ChevronLeft className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <ChevronRight className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        )}
      </button>
    );
  };

  return (
    <section aria-labelledby={id}>
      <div className="mb-3 sm:mb-4 md:mb-8">
        <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] md:grid-cols-[2.75rem_minmax(0,1fr)_2.75rem]">
          <div className="hidden justify-start sm:flex">
            {showControls ? arrow(-1) : null}
          </div>

          <div className="min-w-0 text-center">
            <h2
              id={id}
              className="text-balance text-[clamp(1.5rem,7vw,1.75rem)] sm:text-[2.125rem] font-bold leading-tight tracking-tight text-[#142333] md:text-[44px] md:leading-[52px]"
            >
              {title}
            </h2>
            <p className="mt-1.5 text-balance text-[15px] sm:mt-2 sm:text-wrap sm:text-base leading-6 text-[#697586] md:text-[15px] md:leading-[22px]">
              {description}
            </p>
            <Link
              to={viewAllTo}
              className="mt-2 hidden min-h-11 items-center text-base sm:inline-flex md:mt-3 md:min-h-10 md:text-sm font-semibold text-[#2864a5] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2864a5]"
            >
              View all →
            </Link>
          </div>

          <div className="hidden justify-end sm:flex">
            {showControls ? arrow(1) : null}
          </div>
        </div>

      </div>

      <div className="mb-2 flex items-center justify-between gap-3 sm:hidden">
        {showControls && canScroll ? (
          <div className="flex items-center gap-2">
            {arrow(-1)}
            <span className="min-w-9 text-center text-sm font-medium tabular-nums text-[#697586]" aria-hidden="true">
              {activeIndex + 1}/{listings.length}
            </span>
            {arrow(1)}
          </div>
        ) : null}
        <Link
          to={viewAllTo}
          aria-label={`View all ${title}`}
          className="ml-auto inline-flex min-h-11 items-center justify-center rounded-[10px] border border-[#2864a5] bg-white px-4 text-sm font-semibold text-[#2864a5] transition-colors hover:bg-[#f0f6ff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2864a5]"
        >
          View all →
        </Link>
      </div>

      {rangeLabel ? (
        <p className="sr-only" aria-live="polite">
          {rangeLabel}
        </p>
      ) : null}

      {loading ? (
        <div className="deal-listing-track" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="deal-listing-slide">
              <div className="h-[360px] w-full animate-pulse sm:h-[420px] rounded-2xl border border-[#e4e9ef] bg-white" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ListingState
          tone="error"
          title={`We couldn't load ${title} listings`}
          message="Check your connection and try again."
          actionLabel={onRetry ? "Try again" : undefined}
          onAction={onRetry}
        />
      ) : listings.length === 0 ? (
        <p className="py-8 text-center text-gray-500">{emptyMessage}</p>
      ) : (
        <div
          ref={trackRef}
          className="deal-listing-track"
          onFocusCapture={scrollFocusedCardIntoView}
        >
          {listings.map((property) => (
            <div key={property.ListingKey} className="deal-listing-slide" data-deal-card="">
              {renderCard(property)}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

DealListingSection.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  viewAllTo: PropTypes.string.isRequired,
  listings: PropTypes.arrayOf(PropTypes.object).isRequired,
  loading: PropTypes.bool.isRequired,
  emptyMessage: PropTypes.string.isRequired,
  error: PropTypes.bool,
  onRetry: PropTypes.func,
  renderCard: PropTypes.func.isRequired,
};

export default DealListingSection;
