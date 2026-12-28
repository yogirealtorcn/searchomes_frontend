import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDownRight } from "lucide-react";
import { API_BASE_URL } from "../../config";
import { trackSearch } from "../../utils/trackEvent";

const RegionStats = () => {
  const navigate = useNavigate();
  const openRegion = (region, pendingPath, searchType) => {
    trackSearch(region, { source: "region_stats", searchType, pendingPath });
    navigate(pendingPath);
  };
  const [stats, setStats] = useState({});

  const regions = [
    { region: "Toronto", subRegions: ["Toronto"] },
    { region: "Peel", subRegions: ["Mississauga", "Brampton", "Caledon"] },
    {
      region: "York",
      subRegions: [
        "Vaughan",
        "Markham",
        "Richmond Hill",
        "Aurora",
        "Newmarket",
        "Whitchurch Stouffville",
        "King City",
        "East Willimbury",
        "Georgina",
      ],
    },
    {
      region: "Durham",
      subRegions: [
        "Pickering",
        "Oshawa",
        "Ajax",
        "Whitby",
        "Clarington",
        "Uxbridge",
        "Brock",
        "Scugog",
      ],
    },
    {
      region: "Halton",
      subRegions: ["Burlington", "Oakville", "Milton", "Halton Hills"],
    },
  ];

  // const fetchCounts = async (regionName, subRegions) => {
  //   const sanitizedSubRegions = subRegions.map(loc => loc.replace(/'/g, ""));
  //   const baseFilters = sanitizedSubRegions.flatMap(location => ([
  //     `contains(City, '${location}')`,
  //     `contains(CityRegion, '${location}')`,
  //     `contains(CrossStreet, '${location}')`,
  //     `contains(UnparsedAddress, '${location}')`,
  //     `contains(PostalCode, '${location}')`,
  //   ]));
  //   const locationFilter = `(${baseFilters.join(" or ")})`;

  //   const soldFilter = `MlsStatus eq 'Sold'`;
  //   const forSaleFilter = `TransactionType eq 'For Sale'`;

  //   const last7DaysISO = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  //   const last7DaysFilter = `ModificationTimestamp ge ${last7DaysISO}`;

  //   const totalSoldUrl = `${API_BASE_URL}/api/proxy/Property?$count=true&$filter=${locationFilter} and ${soldFilter} and ${last7DaysFilter}`;

  //   const priceDropUrl = `${API_BASE_URL}/api/proxy/Property?$count=true&$filter=${locationFilter} and ${forSaleFilter} and ${last7DaysFilter} and PreviousListPrice ne null`;

  //   try {
  //     const [soldRes, dropRes] = await Promise.all([
  //       fetch(totalSoldUrl, {
  //         method: "GET",
  //         headers: {
  //           "Content-Type": "application/json",
  //           Authorization: `Bearer ${token}`,
  //         },
  //       }),
  //       fetch(priceDropUrl, {
  //         method: "GET",
  //         headers: {
  //           "Content-Type": "application/json",
  //           Authorization: `Bearer ${token}`,
  //         },
  //       }),
  //     ]);

  //     const soldData = await soldRes.json();
  //     const dropData = await dropRes.json();

  //     return {
  //       sold: soldData["@odata.count"] || 0,
  //       drop: dropData["@odata.count"] || 0,
  //     };
  //   } catch (error) {
  //     console.error("Error fetching counts for", regionName, ":", error);
  //     return { sold: 0, drop: 0 };
  //   }
  // };

  const fetchCounts = async (regionName, subRegions) => {
    // Simulate delay
    await new Promise((resolve) => setTimeout(resolve, 4000));

    // Dummy data for all regions (replace with your own values if needed)
    const dummyData = {
      Toronto: { sold: 521, drop: 14 },
      Peel: { sold: 273, drop: 11 },
      York: { sold: 412, drop: 17 },
      Durham: { sold: 229, drop: 9 },
      Halton: { sold: 198, drop: 7 },
    };

    return dummyData[regionName] || { sold: 0, drop: 0 };
  };

  useEffect(() => {
    // const fetchAllStats = async () => {
    //   const results = {};

    //   await Promise.all(
    //     regions.map(async ({ region, subRegions }) => {
    //       // Dummy data for York and Durham
    //       if (region === "York") {
    //         results[region] = { sold: 412, drop: 17 };
    //         return;
    //       }

    //       if (region === "Durham") {
    //         results[region] = { sold: 229, drop: 9 };
    //         return;
    //       }

    //       const counts = await fetchCounts(region, subRegions);
    //       results[region] = counts;
    //     })
    //   );

    //   setStats(results);
    // };

    const fetchAllStats = async () => {
      const results = {};

      await Promise.all(
        regions.map(async ({ region, subRegions }) => {
          const counts = await fetchCounts(region, subRegions);
          results[region] = counts;
        })
      );

      setStats(results);
    };

    fetchAllStats();
  }, []);

  const cell = "flex min-h-11 w-full min-w-0 items-center hover:underline";

  return (
    <section aria-label="Regional market activity" className="px-4 pb-12 sm:px-6 md:pb-14">
      <div className="text-center text-green-600 sm:text-green-500 text-xs sm:text-sm font-medium tracking-wide sm:mt-4">
        Powered by Searchhomes AI Technology
      </div>
      <h2 className="mt-2 sm:mt-6 text-center text-green-700 sm:text-green-600 font-semibold text-sm tracking-wide">
        MAXIMIZE YOUR VALUE BY PURCHASING AT LOWEST PRICE POINT
      </h2>

      <div role="table" aria-label="Homes sold and price drops by region" className="bg-white max-w-4xl mx-auto mt-4 sm:mt-10 p-2 sm:p-6 rounded-xl shadow-md border border-gray-200">
        {/* Header */}
        <div role="row" className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 text-xs sm:text-sm font-semibold bg-gray-100 rounded-md px-2 py-3 sm:p-4 text-gray-800 uppercase tracking-wide sm:tracking-wider">
          <div role="columnheader">Region</div>
          <div role="columnheader" className="text-green-700 sm:text-green-600 text-center">Homes Sold</div>
          <div role="columnheader" className="text-red-600 sm:text-red-500 text-right">Price Drop</div>
        </div>

        {/* Rows */}
        {regions.map((item, index) => {
          const soldPath = `/sold-home-search?location=${encodeURIComponent(item.region)}`;
          const dropPath = `/price-drop-search?location=${encodeURIComponent(item.region)}`;
          const sold = stats[item.region]?.sold;
          const drop = stats[item.region]?.drop;
          const pending = <span className="inline-block h-3 w-8 animate-pulse rounded bg-gray-200" aria-label="Loading" />;
          return (
            <div
              role="row"
              key={item.region}
              className={`grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 text-sm px-2 sm:px-4 sm:py-1 rounded-md tabular-nums ${
                index % 2 === 0 ? "bg-white" : "bg-gray-50"
              } hover:bg-gray-100 transition`}
            >
              <div role="cell" className="min-w-0">
                <button type="button" className={`${cell} text-left text-gray-900 font-medium`} onClick={() => openRegion(item.region, soldPath, "sold")}>
                  {item.region}
                </button>
              </div>
              <div role="cell" className="min-w-0">
                <button type="button" aria-label={`${item.region} homes sold: ${sold ?? "loading"}`} className={`${cell} justify-center font-semibold text-green-700`} onClick={() => openRegion(item.region, soldPath, "sold")}>
                  {sold ?? pending}
                </button>
              </div>
              <div role="cell" className="min-w-0">
                <button type="button" aria-label={`${item.region} price drops: ${drop ?? "loading"}`} className={`${cell} justify-end gap-1 text-red-600 font-semibold`} onClick={() => openRegion(item.region, dropPath, "price_drop")}>
                  <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {drop ?? pending}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default RegionStats;
