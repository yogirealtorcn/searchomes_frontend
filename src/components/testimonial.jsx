import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { testimonials } from "../assets/testimonialdata";

const controlClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-[#d7dee6] bg-white text-[#142333] shadow-[0_1px_2px_rgba(20,35,51,0.06)] transition-colors hover:border-[#b7c3d0] hover:bg-[#f8fafc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2864a5] disabled:cursor-not-allowed disabled:opacity-40";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const TestimonialCard = ({ testimonial }) => {
  return (
    <div className="bg-white lg:bg-gray-50 p-4 sm:p-6 rounded-xl border shadow-sm hover:shadow-md transition-all h-full">
      <div className="flex items-center mb-3 sm:mb-4">
        <h3 className="text-sm sm:text-base font-semibold text-gray-900">{testimonial.name}</h3>
      </div>
      <div className="flex mb-3 sm:mb-4">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={`w-4 h-4 ${i < testimonial.rating ? "text-yellow-400 fill-current" : "text-gray-300"}`}
          />
        ))}
      </div>
      <p className="text-base leading-relaxed text-gray-600 italic">{testimonial.text}</p>
    </div>
  );
};

const Testimonials = () => {
  const trackRef = useRef(null);
  const [canScroll, setCanScroll] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);
  const [rangeLabel, setRangeLabel] = useState("");

  const updateBounds = useCallback(() => {
    const track = trackRef.current;
    if (!track) {
      setCanScroll(false);
      setAtStart(true);
      setAtEnd(true);
      setRangeLabel("");
      return;
    }

    const slides = Array.from(track.querySelectorAll(".testimonial-slide"));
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
    first += 1;
    last += 1;
    setRangeLabel(
      first === last
        ? `Testimonial ${first} of ${slides.length}`
        : `Testimonials ${first} to ${last} of ${slides.length}`
    );
  }, []);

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
  }, [updateBounds]);

  const visibleCount = (track) => {
    const card = track.querySelector("[data-testimonial-card]");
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
    const card = track.querySelector("[data-testimonial-card]");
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

  const arrow = (direction) => {
    const isPrev = direction < 0;
    const disabled = !canScroll || (isPrev ? atStart : atEnd);
    return (
      <button
        type="button"
        className={`${controlClass} ${canScroll ? "" : "hidden"}`}
        aria-label={`${isPrev ? "Previous" : "Next"} testimonials`}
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
    <section className="py-12 sm:py-20 bg-gray-100" aria-labelledby="client-testimonials-heading">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 sm:mb-10 grid grid-cols-1 items-center gap-3 sm:grid-cols-[2.75rem_minmax(0,1fr)_2.75rem]">
          <div className="hidden justify-start sm:flex">{arrow(-1)}</div>
          <div className="text-center">
            <h2
              id="client-testimonials-heading"
              className="text-2xl sm:text-4xl font-bold text-[#142333] sm:text-gray-900 mb-2 sm:mb-4"
            >
              What Our Clients Say
            </h2>
            <p className="text-base sm:text-xl text-gray-600">Real stories from real homeowners</p>
          </div>
          <div className="hidden justify-end sm:flex">{arrow(1)}</div>
        </div>

        <div className="mb-3 flex items-center justify-center gap-2 sm:hidden">
          {arrow(-1)}
          {arrow(1)}
        </div>

        {rangeLabel ? (
          <p className="sr-only" aria-live="polite">
            {rangeLabel}
          </p>
        ) : null}

        <div ref={trackRef} className="testimonial-track">
          {testimonials.map((testimonial) => (
            <div key={testimonial.id} className="testimonial-slide" data-testimonial-card="">
              <TestimonialCard testimonial={testimonial} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
