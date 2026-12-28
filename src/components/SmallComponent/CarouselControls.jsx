import PropTypes from "prop-types";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";

const controlClass =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-[#24558F] transition-colors hover:border-[#87BCFF] hover:bg-blue-50 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40";

const CarouselControls = ({
  index,
  total,
  onPrev,
  onNext,
  playing,
  onTogglePlay,
  label = "slide",
  disablePrev = false,
  disableNext = false,
  className = "",
}) => (
  <div className={`flex items-center gap-2 ${className}`}>
    <button type="button" className={controlClass} aria-label={`Previous ${label}`} onClick={onPrev} disabled={disablePrev}>
      <ArrowLeft size={18} aria-hidden="true" />
    </button>
    <button type="button" className={controlClass} aria-label={`Next ${label}`} onClick={onNext} disabled={disableNext}>
      <ArrowRight size={18} aria-hidden="true" />
    </button>
    <span className="ml-auto text-sm tabular-nums text-slate-500" aria-live="polite">
      {index + 1} / {total}
    </span>
    {onTogglePlay ? (
      <button
        type="button"
        className={controlClass}
        aria-label={playing ? `Pause ${label}s` : `Play ${label}s`}
        onClick={onTogglePlay}
      >
        {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
      </button>
    ) : null}
  </div>
);

CarouselControls.propTypes = {
  index: PropTypes.number,
  total: PropTypes.number,
  onPrev: PropTypes.func,
  onNext: PropTypes.func,
  playing: PropTypes.bool,
  onTogglePlay: PropTypes.func,
  label: PropTypes.string,
  disablePrev: PropTypes.bool,
  disableNext: PropTypes.bool,
  className: PropTypes.string,
};

export default CarouselControls;
