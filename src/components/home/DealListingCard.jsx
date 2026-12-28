import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { Bath, Bed, MapPin } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import GatedPrice from "../gated/GatedPrice";
import GatedAddress from "../gated/GatedAddress";
import PropertyImage from "../properties/abra/PropertyImage";
import PropertyViewCount from "../SmallComponent/PropertyViewCount";
import { listingBathrooms, listingBedrooms } from "../../utils/listingCounts";

const cleanPart = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

const displayCity = (city) =>
  cleanPart(city).replace(/^(Toronto)\s+[CEW]\d{1,2}$/i, "$1");

const propertyTypeLabel = (property) =>
  cleanPart(
    property.PropertySubType ||
      property.BoardPropertyType ||
      property.propertyType
  );

const isNonResidentialCount = (property) =>
  /parking|locker/i.test(propertyTypeLabel(property));

const locationLine = (property) => {
  const city = displayCity(property.City || property.city);
  const province = cleanPart(property.StateOrProvince || property.province);
  if (city && province) return `${city}, ${province}`;
  return city || province || "";
};

const streetLine = (property) => {
  const structured = [
    property.StreetNumber,
    property.StreetName,
    property.StreetSuffix,
    property.UnitNumber ? `#${property.UnitNumber}` : "",
  ]
    .map(cleanPart)
    .filter((part) => part && !/^n\/?a$/i.test(part))
    .join(" ");
  if (structured) return structured;

  const full = cleanPart(property.UnparsedAddress);
  if (!full) return "";
  const first = full.split(",")[0].trim();
  if (/^\d/.test(first)) return first;
  return full;
};

const countLabel = (value, singular, plural) => {
  if (value === "N/A") return null;
  return `${value} ${value === 1 ? singular : plural}`;
};

const imageAlt = (property) => {
  const place =
    cleanPart(property.UnparsedAddress) ||
    cleanPart(property.publicAddress) ||
    locationLine(property);
  return place ? `Property at ${place}` : "Property listing photo";
};

const listingPropType = PropTypes.shape({
  MediaURL: PropTypes.string,
  thumbnailUrl: PropTypes.string,
  UnparsedAddress: PropTypes.string,
  publicAddress: PropTypes.string,
  CountyOrParish: PropTypes.string,
  ListPrice: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  classificationCategory: PropTypes.string,
  classificationLabel: PropTypes.string,
  listingAccess: PropTypes.string,
});

const DealListingCardBody = ({ property }) => {
  const { hasAccess } = useAuth();
  const imageUrl = property.MediaURL || property.thumbnailUrl || "";
  const typeLabel = propertyTypeLabel(property);
  const hideCounts = isNonResidentialCount(property);
  const beds = hideCounts ? null : countLabel(listingBedrooms(property), "bed", "beds");
  const baths = hideCounts ? null : countLabel(listingBathrooms(property), "bath", "baths");
  const hasFacts = Boolean(beds || baths || (hideCounts && typeLabel));
  const location = locationLine(property);
  const addressLocked = !hasAccess || property.listingAccess === "gated";
  const street = addressLocked ? "" : streetLine(property);
  const showFullAddress =
    !addressLocked && street && street === cleanPart(property.UnparsedAddress);

  return (
    <>
      <div className="deal-listing-photo relative aspect-[16/10] w-full overflow-hidden rounded-t-2xl bg-gray-100 sm:aspect-auto sm:h-[220px] md:h-[232px]">
        <PropertyImage src={imageUrl} alt={addressLocked ? "Property listing photo" : imageAlt(property)} />
        {typeLabel ? (
          <span className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-[#142333] shadow-sm md:text-xs">
            {typeLabel}
          </span>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col px-4 pb-4 pt-4 md:px-5 md:pt-[18px]">
        <GatedPrice
          price={property.ListPrice}
          property={property}
          className="break-words text-[22px] md:whitespace-nowrap md:text-[23px] font-bold leading-7 text-[#142333]"
        />
        <PropertyViewCount property={property} className="mt-1.5" />

        {addressLocked ? (
          <GatedAddress
            address={property.UnparsedAddress}
            publicAddress={property.publicAddress}
            county={property.CountyOrParish}
            property={property}
            className="mt-1.5 break-words text-[15px] font-medium leading-6 text-[#142333]"
          />
        ) : street ? (
          <p className="mt-1.5 break-words text-[15px] font-medium leading-6 text-[#142333]">
            {street}
          </p>
        ) : null}

        {!addressLocked && location && (!showFullAddress || !street.includes(location)) ? (
          <p className="mt-1 flex items-start gap-1.5 text-sm leading-5 text-[#697586] md:text-[13px]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{location}</span>
          </p>
        ) : null}

        <div className="h-4 shrink-0 sm:hidden" aria-hidden="true" />
        <div className="mt-auto border-t border-[#e4e9ef] pt-3.5">
          <div className={`flex flex-wrap sm:min-h-5 ${hasFacts ? "" : "max-sm:hidden"} items-center gap-x-4 gap-y-2`}>
            {beds ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-[#142333]">
                <Bed className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {beds}
              </span>
            ) : null}
            {baths ? (
              <span className="inline-flex items-center gap-1.5 text-sm text-[#142333]">
                <Bath className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                {baths}
              </span>
            ) : null}
            {hideCounts && typeLabel ? (
              <span className="text-sm text-[#697586]">{typeLabel}</span>
            ) : null}
          </div>
          <span className={`${hasFacts ? "mt-3" : "sm:mt-3"} inline-flex text-sm font-semibold text-[#2864a5]`}>
            View property →
          </span>
        </div>
      </div>
    </>
  );
};

DealListingCardBody.propTypes = {
  property: listingPropType.isRequired,
};

const cardClassName =
  "deal-listing-card flex h-full flex-col sm:min-h-[400px] overflow-hidden rounded-2xl border border-[#e4e9ef] bg-white text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2864a5] md:min-h-[448px]";

const DealListingCard = ({ property, href, onActivate }) => {
  if (href) {
    return (
      <Link to={href} className={cardClassName} onClick={() => onActivate?.(property)}>
        <DealListingCardBody property={property} />
      </Link>
    );
  }

  return (
    <div
      className={`${cardClassName} cursor-pointer`}
      tabIndex={0}
      onClick={() => onActivate?.(property)}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onActivate?.(property);
        }
      }}
    >
      <DealListingCardBody property={property} />
    </div>
  );
};

DealListingCard.propTypes = {
  property: listingPropType.isRequired,
  href: PropTypes.string,
  onActivate: PropTypes.func,
};

export default DealListingCard;
