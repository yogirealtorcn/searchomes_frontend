import PropTypes from "prop-types";
import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import { useReducedMotion } from "framer-motion";
import CarouselControls from "./CarouselControls";

/** Touch carousel with controls placed below the slides. */
const MobileCarousel = ({ items, renderItem, label = "slide", ariaLabel, autoplay = false, startPaused = false }) => {
  const reducedMotion = useReducedMotion();
  const [swiper, setSwiper] = useState(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(null);
  const total = items.length;
  const isPlaying = autoplay && (playing ?? (!startPaused && !reducedMotion));

  useEffect(() => {
    if (!swiper || !isPlaying || total < 2) return undefined;
    const timer = window.setInterval(() => {
      if (swiper.destroyed) return;
      swiper.slideTo((swiper.activeIndex + 1) % total);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [swiper, isPlaying, total]);

  const go = (delta) => {
    if (!swiper) return;
    if (autoplay) setPlaying(false);
    swiper.slideTo((swiper.activeIndex + delta + total) % total);
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") go(-1);
        if (event.key === "ArrowRight") go(1);
      }}
    >
      <Swiper
        slidesPerView={1}
        spaceBetween={16}
        speed={reducedMotion ? 0 : 300}
        onSwiper={setSwiper}
        onSlideChange={(instance) => setIndex(instance.activeIndex)}
        onTouchStart={() => autoplay && setPlaying(false)}
        className="mobile-carousel"
      >
        {items.map((item) => (
          <SwiperSlide key={item.id} className="!h-auto">
            {renderItem(item)}
          </SwiperSlide>
        ))}
      </Swiper>
      {total > 1 ? (
        <CarouselControls
          className="mt-4"
          index={index}
          total={total}
          label={label}
          onPrev={() => go(-1)}
          onNext={() => go(1)}
          playing={isPlaying}
          onTogglePlay={autoplay ? () => setPlaying(!isPlaying) : undefined}
        />
      ) : null}
    </div>
  );
};

MobileCarousel.propTypes = {
  items: PropTypes.array.isRequired,
  renderItem: PropTypes.func.isRequired,
  label: PropTypes.string,
  ariaLabel: PropTypes.string,
  autoplay: PropTypes.bool,
  startPaused: PropTypes.bool,
};

export default MobileCarousel;
