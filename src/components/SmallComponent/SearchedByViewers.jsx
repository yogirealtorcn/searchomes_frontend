import React, { useMemo } from "react";
import { getSiteViewerCount } from "../../utils/fakeViewCount";

/** Hero social-proof pill — site-wide count that only grows day over day */
const SearchedByViewers = ({ count, className = "" }) => {
  const value = useMemo(
    () => (count != null ? Number(count) : getSiteViewerCount()),
    [count]
  );
  const formatted = value.toLocaleString();

  return (
    <div
      className={`inline-flex max-w-full flex-wrap items-center justify-center text-center rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-black/5 ${className}`}
    >
      <span>Searched by </span>
      <span className="mx-1 text-[#24558F]">{formatted}+</span>
      <span> Viewers</span>
    </div>
  );
};

export default SearchedByViewers;
