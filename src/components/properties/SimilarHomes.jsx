import PropTypes from "prop-types";
import { Link, useNavigate } from "react-router-dom";
import { baseRegion, recommendationSummary } from "../../utils/recommendations";
import { propertyPath } from "../../utils/propertyUrl";
import { trackPropertyClick, trackSearch } from "../../utils/trackEvent";
import PropertyCard from "./abra/PropertyCard";

const SimilarHomes = ({ property, recommendations, images, offMarket = false }) => {
  const navigate = useNavigate();
  const area = property.CityRegion
    ? baseRegion(property.CityRegion, property.City)
    : property.City;
  const summary = offMarket
    ? "More off-market properties"
    : recommendationSummary(property, recommendations);

  const openRecommendation = (listing) => {
    trackPropertyClick(listing, {
      source: "recommendation",
      ...(offMarket && { category: "off_market" }),
    });
    navigate(offMarket ? `/off-market/${encodeURIComponent(listing.ListingKey)}` : propertyPath(listing));
  };

  return (
    <section className="mt-12 border-t border-gray-100 pt-8" aria-labelledby="similar-homes-title">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 mb-4">
        <div className="min-w-0">
          <h2 id="similar-homes-title" className="text-xl sm:text-2xl font-semibold text-gray-900">
            Similar homes
          </h2>
          <p className="text-sm text-gray-500 mt-1">{summary}</p>
        </div>
        {(offMarket || area) && (
          <Link
            to={offMarket ? "/off-market/all" : `/show/all?location=${encodeURIComponent(area)}`}
            onClick={offMarket ? undefined : () => trackSearch(area, { source: "view_area" })}
            className="inline-flex min-h-11 items-center text-sm font-medium text-[#397DCD] hover:underline whitespace-nowrap"
          >
            {offMarket ? "View all off-market homes" : "View area"}
          </Link>
        )}
      </div>
      {recommendations.length === 0 ? (
        <p className="text-sm text-gray-500">
          {offMarket ? "No similar off-market listings are available right now." : "No similar listings found in this area right now."}
        </p>
      ) : (
        <div className="listing-grid-related">
          {recommendations.map((rec) => (
            <PropertyCard
              key={rec.ListingKey}
              property={rec}
              imageUrl={offMarket ? rec.MediaURL : images?.[rec.ListingKey]}
              imageLoading={!offMarket && images?.[rec.ListingKey] === undefined}
              onClick={openRecommendation}
              typeLabel={rec.PropertySubType || rec.BoardPropertyType}
              showTime={false}
              showArea={false}
            />
          ))}
        </div>
      )}
    </section>
  );
};

SimilarHomes.propTypes = {
  property: PropTypes.object.isRequired,
  recommendations: PropTypes.arrayOf(PropTypes.object).isRequired,
  images: PropTypes.object,
  offMarket: PropTypes.bool,
};

export default SimilarHomes;
