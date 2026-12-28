import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, Quote } from "lucide-react";
import { useReducedMotion } from "framer-motion";

const controlClass =
  "inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 text-[#24558F] transition-colors hover:border-[#87BCFF] hover:bg-blue-50 focus-visible:outline-blue-600";

const BuyerStorySection = ({ testimonials = [], backgroundImage }) => {
  const stories = testimonials.filter((item) => item?.text && item?.location);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(null);
  const [hovering, setHovering] = useState(false);
  const touchStart = useRef(null);
  const reducedMotion = useReducedMotion();
  const count = stories.length;
  const active = index % (count || 1);
  const autoplay = playing ?? !reducedMotion;

  useEffect(() => {
    if (count < 2 || !autoplay || hovering) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [autoplay, count, hovering]);

  if (!count) return null;

  const move = (delta) => {
    setPlaying(false);
    setIndex((current) => (current + delta + count) % count);
  };

  return (
    <section
      aria-label="Homebuyer stories"
      aria-roledescription="carousel"
      className="estate-container pb-12"
    >
      <div
        className="relative isolate touch-pan-y touch-pinch-zoom overflow-hidden rounded-2xl border border-slate-200 bg-[#eff6ff] md:flex md:items-center md:py-8 lg:py-12"
        onTouchStart={(event) => {
          touchStart.current = event.touches.length === 1 ? event.touches[0] : null;
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          if (!start || count < 2) return;
          const end = event.changedTouches[0];
          const dx = end.clientX - start.clientX;
          if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(end.clientY - start.clientY)) {
            move(dx < 0 ? 1 : -1);
          }
        }}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) setPlaying(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "ArrowRight") move(1);
        }}
      >
        <div className="relative aspect-[3/2] md:aspect-auto md:absolute md:inset-y-0 md:right-0 md:h-full md:w-[68%]">
          {stories.map((story, i) => (
            <img
              key={story.id}
              src={story.image || backgroundImage}
              alt={story.imageAlt || (story.location ? `Home for the ${story.location} story` : "")}
              loading="lazy"
              aria-hidden={i !== active}
              className={`absolute inset-0 h-full w-full object-cover object-center motion-safe:transition-opacity motion-safe:duration-700 ${i === active ? "opacity-100" : "opacity-0"}`}
            />
          ))}
        </div>
        <div
          className="relative bg-white p-4 sm:p-6 md:ml-8 md:w-[47%] md:rounded-2xl md:shadow-lg lg:ml-12 lg:w-[41%] lg:p-8"
        >
          <h2 className="flex items-center gap-3 text-sm font-semibold text-[#24558F]">
            <Quote aria-hidden="true" size={26} fill="currentColor" strokeWidth={0} className="rotate-180 text-[#87BCFF]" />
            Buyer stories
          </h2>
          <div className="mt-4 grid" aria-live={autoplay ? "off" : "polite"}>
            {stories.map((story, i) => (
              <figure
                key={story.id}
                aria-hidden={i !== active}
                className={`col-start-1 row-start-1 flex flex-col justify-between gap-6 motion-safe:transition-opacity motion-safe:duration-300 ${i === active ? "opacity-100 delay-150" : "pointer-events-none select-none opacity-0"}`}
              >
                <blockquote className="max-w-[48ch] text-[clamp(1.125rem,2vw,1.375rem)] font-medium leading-relaxed tracking-tight text-[#142333]">
                  “{story.text}”
                </blockquote>
                <figcaption className="text-sm text-slate-500">
                  <span className="block font-semibold text-[#142333]">{story.name || story.location}</span>
                  {story.name && story.location}
                  {story.sample && <span>{story.name ? " · " : ""}Sample testimonial</span>}
                </figcaption>
              </figure>
            ))}
          </div>
          {count > 1 && (
            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
              <button type="button" className={controlClass} aria-label="Previous story" onClick={() => move(-1)}>
                <ArrowLeft size={18} />
              </button>
              <button type="button" className={controlClass} aria-label="Next story" onClick={() => move(1)}>
                <ArrowRight size={18} />
              </button>
              <span className="ml-auto text-sm tabular-nums text-slate-500">{active + 1} / {count}</span>
              <button type="button" className={controlClass} aria-label={autoplay ? "Pause stories" : "Play stories"} onClick={() => setPlaying(!autoplay)}>
                {autoplay ? <Pause size={16} /> : <Play size={16} />}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default BuyerStorySection;
