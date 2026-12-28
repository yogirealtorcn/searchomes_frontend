import PropTypes from "prop-types";
import { useState } from "react";
import logo from "../../../assets/searchomes-logo-small.svg";

const isPlaceholder = (src) => !src || /via\.placeholder\.com/.test(src);

/** Listing photo with a stable loading state and a branded fallback. */
const PropertyImage = ({ src, alt = "Property", loading = false, className = "" }) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const usable = !isPlaceholder(src) && failedSrc !== src;

  if (!usable) {
    if (loading) {
      return (
        <div className="h-full w-full animate-pulse bg-gray-200" role="img" aria-label="Loading photo" />
      );
    }
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#eef3f8] text-sm text-[#697586]"
        role="img"
        aria-label="Photo unavailable"
      >
        <img src={logo} alt="" aria-hidden="true" className="h-10 w-10 object-contain opacity-60" />
        <span aria-hidden="true">Photo unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoadedSrc(src)}
      onError={() => setFailedSrc(src)}
      className={`h-full w-full bg-gray-100 object-cover transition-opacity duration-300 motion-reduce:transition-none ${
        loadedSrc === src ? "opacity-100" : "opacity-0"
      } ${className}`}
    />
  );
};

PropertyImage.propTypes = {
  src: PropTypes.string,
  alt: PropTypes.string,
  loading: PropTypes.bool,
  className: PropTypes.string,
};

export default PropertyImage;
