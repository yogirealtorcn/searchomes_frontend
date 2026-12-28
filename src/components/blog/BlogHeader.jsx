import PropTypes from "prop-types";
const CATEGORIES = [
  "News",
  "Insights",
  "Thorold",
  "Innisfil",
  "Grimsby",
  "Mississauga",
  "Calgary",
];

const BlogHeader = ({ selected = "", onSelect }) => {
  return (
    <header className="text-center py-4 sm:py-8">
      <h1 className="text-[clamp(1.75rem,7vw,2.25rem)] font-bold leading-tight text-[#142333] sm:text-gray-900">
        The Searchomes Insights
      </h1>
      <p className="mx-auto mt-2 max-w-[65ch] text-gray-600">
        Explore our latest blog posts and stay updated on the latest real estate
      </p>

      <div
        role="group"
        aria-label="Filter articles by category"
        className="mt-4 flex flex-wrap justify-center gap-2 text-sm font-medium text-gray-600"
      >
        {["All", ...CATEGORIES].map((item) => {
          const value = item === "All" ? "" : item;
          const active = selected === value;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect?.(value)}
              className={`min-h-11 rounded-full border px-4 transition-colors ${
                active
                  ? "border-[#2864a5] bg-[#2864a5] text-white"
                  : "border-[#d7dee6] bg-white hover:border-[#87BCFF] hover:text-[#24558F]"
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>
    </header>
  );
};

BlogHeader.propTypes = {
  selected: PropTypes.string,
  onSelect: PropTypes.func,
};

export default BlogHeader;
