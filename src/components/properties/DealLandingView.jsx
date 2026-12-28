import { Link } from "react-router-dom";
import { CalendarDays, Home, MapPin, Search } from "lucide-react";
import { DealPropertyCard } from "../home/PropertyDealsSection";
import BuyerStorySection from "../home/BuyerStorySection";
import ListingStatsStrip from "./ListingStatsStrip";
import SaleFiltersBar from "./SaleFiltersBar";
import { ListingState } from "./ListingResults";
import mapleLeaf from "../../assets/canadian-flag.svg";
import skylineImage from "../../assets/estate-landing/estate-skyline.webp";
import storyImage from "../../assets/estate-landing/testimonial-house.webp";

const BUYER_STORIES = {
  estate: [
    {
      id: "estate-01",
      name: "Emily & Daniel Carter",
      location: "Oakville, Ontario · Homebuyers",
      text: "From the moment we walked in, we fell in love with the original hardwood floors and the beautiful backyard. This house had a story, and we were ready to start our own.",
      image: "/testimonials/estate-sale-01-oakville.webp",
      imageAlt: "Charming traditional red-brick house surrounded by mature trees.",
    },
    {
      id: "estate-02",
      name: "Jennifer Wilson",
      location: "Toronto, Ontario · Homebuyer",
      text: "We wanted a home with character in an established neighbourhood. Searchomes helped us find a beautiful bungalow that was perfect for our growing family.",
      image: "/testimonials/estate-sale-02-toronto.webp",
      imageAlt: "Classic Canadian bungalow with a flower garden and welcoming porch.",
    },
  ],
  power_of_sale: [
    {
      id: "pos-01",
      name: "Michael & Sarah Thompson",
      location: "Brampton, Ontario · Homebuyers",
      text: "We were looking for a home with renovation potential. Searchomes helped us discover a property we would have otherwise missed. Today, it’s the home we always imagined.",
      image: "/testimonials/power-of-sale-01-brampton.webp",
      imageAlt: "Renovated detached brick house with a landscaped front yard.",
    },
    {
      id: "pos-02",
      name: "Raj Patel",
      location: "Mississauga, Ontario · First-time homebuyer",
      text: "Buying a power of sale property felt overwhelming at first. Having the right information helped us understand the process and make an offer with confidence.",
      image: "/testimonials/power-of-sale-02-mississauga.webp",
      imageAlt: "Modern two-storey suburban house with a double garage.",
    },
  ],
  off_market: [
    {
      id: "off-market-01",
      name: "Aman & Priya Singh",
      location: "Milton, Ontario · Homebuyers",
      text: "We had been searching for months without finding the right place. Through Searchomes, we discovered a privately listed home in the exact neighbourhood we wanted.",
      image: "/testimonials/off-market-01-milton.webp",
      imageAlt: "Contemporary detached house with stone finishes and large windows.",
    },
    {
      id: "off-market-02",
      name: "David Anderson",
      location: "Vaughan, Ontario · Home seller",
      text: "Privacy was important to us when selling our home. We wanted to connect with serious buyers without publicly advertising our property. The experience was exactly what we needed.",
      image: "/testimonials/off-market-02-vaughan.webp",
      imageAlt: "Premium modern residence with warm exterior lighting and a private driveway.",
    },
  ],
};

export const FEATURED_LIMIT = 5;

const FeaturedSkeleton = () => (
  <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-md">
    <div className="aspect-[4/3] lg:aspect-square animate-pulse bg-gray-200" />
    <div className="space-y-3 p-4">
      <div className="h-5 w-2/3 animate-pulse rounded bg-gray-200" />
      <div className="h-4 w-1/2 animate-pulse rounded bg-gray-200" />
      <div className="h-4 w-3/4 animate-pulse rounded bg-gray-200" />
    </div>
  </div>
);

export default function DealLandingView({
  content, query, setQuery, startSearch, stats, statsLoading,
  cards, listingsLoading, listingsError = false, onRetryListings, handleCardClick, trackListingsCta,
  listingPath, featuredPath = listingPath, guide, popularLocations, onFinalSearch, filters,
}) {
  const isEstate = content.key === "estate";
  const showWeeklyStat = stats?.newThisWeek != null || (statsLoading && content.key !== "off_market");
  const statItems = [
    {
      key: "active",
      icon: Home,
      value: stats?.activeListings,
      label:
        stats?.activeListings === 1 && content.singleLabel
          ? content.singleLabel
          : content.countLabel,
    },
    ...(showWeeklyStat
      ? [
          {
            key: "week",
            icon: CalendarDays,
            value: stats?.newThisWeek,
            label: "New this week",
          },
        ]
      : []),
    {
      key: "coverage",
      icon: MapPin,
      value: stats?.areasCovered ?? stats?.citiesCovered,
      label:
        stats?.areasCovered == null
          ? "Cities covered"
          : stats.areasCovered === 1
            ? "Area covered"
            : "Areas covered",
    },
  ];
  return (
    <div className="bg-white text-[#142333]">
      <section className="relative isolate overflow-hidden bg-[#071e36]">
        <img
          src={content.heroImage}
          alt=""
          className={content.key === "power_of_sale"
            ? "absolute inset-y-0 right-0 h-full w-full object-cover object-[65%_center] md:w-[69%] md:object-center"
            : "absolute inset-0 h-full w-full object-cover object-[70%_center] md:object-center"}
        />
        <div className="absolute inset-0 bg-[#0b1c33]/40 md:bg-transparent" />
        <div className={content.key === "power_of_sale"
          ? "absolute inset-0 bg-gradient-to-r from-[#071e36]/90 to-transparent md:from-[#071e36] md:from-[31%] md:to-[64%]"
          : "absolute inset-0 bg-gradient-to-r from-[#071e36]/95 via-[#0b1c33]/60 to-transparent md:via-[#071e36]/35 md:to-75%"} />
        <div className="estate-container relative flex min-h-[400px] items-center py-10 md:min-h-[42.5vw] md:py-12">
          <div className="w-full md:w-[48%]">
            <p className="inline-flex items-center gap-2 text-xs lg:text-xl font-semibold uppercase tracking-[0.18em] text-white">
              <img src={mapleLeaf} alt="" className="h-4 w-4 lg:h-8 lg:w-8" />
              {content.region}
            </p>
            <h1 className="mt-4 text-[clamp(2rem,10vw,2.5rem)] font-bold md:text-[clamp(2.5rem,6.5vw,7rem)] leading-[1.05] tracking-tight text-white">
              {content.title}
              <br />
              Homes
            </h1>
            <p className="mt-3 max-w-[30ch] text-[clamp(1.0625rem,2vw,2rem)] md:mt-4 md:max-w-[22ch] leading-snug text-white">
              {content.tagline}
            </p>
            <form
              className="mt-6 flex w-full items-center rounded-xl bg-white p-1 lg:p-2 shadow-sm focus-within:ring-2 focus-within:ring-[#87BCFF]"
              onSubmit={startSearch}
            >
              <label className="relative min-w-0 flex-1" htmlFor="deal-hero-search">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="deal-hero-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label={content.searchLabel}
                  placeholder={content.placeholder}
                  className="h-11 lg:h-14 xl:text-xl w-full rounded-lg border-0 bg-white pl-9 pr-1 text-base placeholder:text-base xl:placeholder:text-xl placeholder:text-slate-500 text-[#142333] outline-none focus:ring-0"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-11 min-w-11 lg:h-14 xl:text-xl shrink-0 items-center justify-center gap-2 rounded-lg bg-[#87BCFF] px-4 sm:px-5 text-sm font-semibold text-[#142333] transition-colors hover:bg-[#7FB1F0]"
              >
                <Search className="h-4 w-4" />
                <span className="sr-only sm:not-sr-only">Search</span>
              </button>
            </form>
            {popularLocations && (
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm font-medium text-white sm:flex sm:flex-wrap md:gap-x-4 md:gap-y-0">
                {popularLocations.map(city => (
                  <button
                    key={city}
                    type="button"
                    aria-pressed={query === city}
                    onClick={() => setQuery(city)}
                    className="min-h-11 rounded-full border border-white/40 bg-white/10 px-3 hover:text-[#87BCFF] aria-pressed:border-[#87BCFF] aria-pressed:text-[#87BCFF] md:rounded-none md:border-0 md:bg-transparent md:px-0 md:underline md:decoration-[#87BCFF] md:underline-offset-4"
                  >
                    {city}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {(statsLoading || stats) && (
        <ListingStatsStrip items={statItems} loading={statsLoading} />
      )}

      <section className={isEstate ? "estate-featured bg-[#F7F8FA] pt-12 pb-12 md:pt-16" : "bg-[#F7F8FA] py-12"}>
        <div className="estate-container">
          <div className="estate-featured-header">
            <h2 className="text-balance text-center text-[clamp(1.5rem,3vw,2.75rem)] font-bold leading-tight tracking-tight">
              {content.featuredHeading}
            </h2>
            <Link
              to={featuredPath}
              onClick={() => trackListingsCta("view_all_properties")}
              className="inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-[#2864a5] hover:underline sm:text-base xl:text-xl"
            >
              View all →
            </Link>
          </div>

          {filters ? (
            <SaleFiltersBar filters={filters} subtitle={content.label || content.badge} />
          ) : null}

          {listingsLoading ? (
            <div className="estate-listings">
              {Array.from({ length: FEATURED_LIMIT }).map((_, index) => (
                <div key={index}>
                  <FeaturedSkeleton />
                </div>
              ))}
            </div>
          ) : listingsError ? (
            <ListingState
              tone="error"
              title="We couldn't load featured homes"
              message="Check your connection and try again."
              actionLabel={onRetryListings ? "Try again" : undefined}
              onAction={onRetryListings}
            />
          ) : cards.length === 0 ? (
            filters?.hasCustomFilters ? (
              <ListingState
                title="No homes match these filters"
                message="Try a different property type, status, or price range."
                actionLabel="Reset filters"
                onAction={filters.onReset}
              />
            ) : (
              <p className="py-12 text-center text-[#697586]">
                {content.emptyMessage}
              </p>
            )
          ) : (
            <div className="estate-listings">
              {cards.slice(0, FEATURED_LIMIT).map((property) => (
                <div key={property.ListingKey}>
                  <DealPropertyCard
                    property={property}
                    onClick={handleCardClick}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {guide ?? (
        <section className="text-center">
          <div className="estate-container py-12 md:pt-8">
            <div className="mb-4 flex items-center justify-center gap-4">
              <span className="h-px w-24 bg-[#2864a5]" />
              <img src={mapleLeaf} alt="" className="h-8 w-8 md:h-12 md:w-12" />
              <span className="h-px w-24 bg-[#2864a5]" />
            </div>
            <h2 className="estate-heading">{content.introHeading}</h2>
            <p className="estate-copy">
              {content.intro}
            </p>
          </div>
          <img
            src={content.interior}
            alt={content.interiorAlt}
            className="block aspect-[3/2] w-full object-cover md:aspect-[2.64/1]"
            loading="lazy"
          />
          <div className="estate-container pt-12 pb-8 md:py-[6vw]">
            <h2 className="estate-heading">{content.secondHeading}</h2>
            <p className="estate-copy">
              {content.second}
            </p>
          </div>
        </section>
      )}

      <div className="pt-4">
        <BuyerStorySection
          testimonials={BUYER_STORIES[content.key] || []}
          backgroundImage={storyImage}
        />
      </div>

      <section className="relative isolate overflow-hidden">
        <img
          src={skylineImage}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-[#0b1c33]/60 md:bg-transparent md:bg-gradient-to-b md:from-[#0b1c33]/20 md:via-[#0b1c33]/65 md:to-[#0b1c33]/10" />
        <div className="estate-container relative flex min-h-[320px] flex-col items-center justify-center py-12 text-center md:grid md:min-h-[38vw] md:grid-rows-[1fr_auto_1fr] md:justify-items-center md:py-6">
          <h2 className="estate-heading text-white md:row-start-2">
            {content.ctaTitle}
          </h2>
          <Link
            to={listingPath}
            onClick={(event) => {
              if (onFinalSearch) {
                event.preventDefault();
                onFinalSearch();
              } else {
                trackListingsCta("final_cta");
              }
            }}
            className="mt-6 inline-flex min-h-12 max-w-full items-center justify-center rounded-lg md:row-start-3 md:self-start bg-[#87BCFF] px-6 text-base md:h-auto md:px-12 md:py-6 md:text-[clamp(1.125rem,2vw,1.75rem)] font-semibold text-[#142333] transition-colors hover:bg-[#7FB1F0]"
          >
            {content.ctaLabel} →
          </Link>
        </div>
      </section>
    </div>
  );
}
