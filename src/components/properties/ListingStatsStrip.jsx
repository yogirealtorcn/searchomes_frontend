import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const formatStat = (value) =>
  typeof value === "number" ? value.toLocaleString() : "—";

const CountUp = ({ value, play }) => {
  const [display, setDisplay] = useState(() =>
    typeof value === "number" && !prefersReducedMotion() ? 0 : value
  );

  useEffect(() => {
    if (typeof value !== "number") {
      setDisplay(value);
      return undefined;
    }
    if (prefersReducedMotion()) {
      setDisplay(value);
      return undefined;
    }
    if (!play) {
      setDisplay(0);
      return undefined;
    }

    const duration = 700;
    const start = performance.now();
    let frame = 0;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(Math.round(value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    setDisplay(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [play, value]);

  return formatStat(display);
};

CountUp.propTypes = {
  value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  play: PropTypes.bool,
};

const ListingStatsStrip = ({ items, loading = false }) => {
  const sectionRef = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return undefined;
    if (prefersReducedMotion()) {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (!loading && items.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      aria-label="Listing statistics"
      className="listing-stats"
    >
      <dl
        className="listing-stats-strip"
        style={{ "--stat-columns": items.length }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const finalValue = formatStat(item.value);
          return (
            <div className="listing-stat" key={item.key}>
              <span className="listing-stat-icon" aria-hidden="true">
                <Icon strokeWidth={1.75} />
              </span>
              <div className="listing-stat-copy">
                <dt className="listing-stat-label">{item.label}</dt>
                <dd className="listing-stat-value">
                  {loading ? (
                    <span className="listing-stat-skeleton" aria-hidden="true" />
                  ) : (
                    <>
                      <span aria-hidden="true">
                        <CountUp value={item.value} play={inView} />
                      </span>
                      <span className="sr-only">{finalValue}</span>
                    </>
                  )}
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
};

ListingStatsStrip.propTypes = {
  loading: PropTypes.bool,
  items: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      icon: PropTypes.elementType.isRequired,
      value: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
      label: PropTypes.string,
    })
  ).isRequired,
};

export default ListingStatsStrip;
