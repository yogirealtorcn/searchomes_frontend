import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDownRight } from "lucide-react";

const RegionStats = () => {
  const navigate = useNavigate();
  const token = "YOUR_AUTH_TOKEN"; // Replace with actual token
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

  //   const totalSoldUrl = `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$count=true&$filter=${locationFilter} and ${soldFilter} and ${last7DaysFilter}`;

  //   const priceDropUrl = `https://backend-theta-rust-73.vercel.app/api/proxy/Property?$count=true&$filter=${locationFilter} and ${forSaleFilter} and ${last7DaysFilter} and PreviousListPrice ne null`;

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

  return (
    <>
      <div className="text-center text-green-500 text-xs sm:text-sm font-medium tracking-wide mt-4">
        Powered by Searchhomes AI Technology
      </div>
      <div className="mt-6 text-center text-green-600 font-semibold text-xs sm:text-sm tracking-wide px-4">
        MAXIMIZE YOUR VALUE BY PURCHASING AT LOWEST PRICE POINT
      </div>

      <div className="bg-white max-w-4xl mx-auto mt-6 sm:mt-10 p-4 sm:p-6 rounded-xl shadow-md border border-gray-200">
        {/* Header */}
        <div className="grid grid-cols-3 text-[10px] sm:text-sm font-semibold bg-gray-100 rounded-md p-2 sm:p-4 text-gray-800 uppercase tracking-wider">
          <div>Region</div>
          <div className="text-green-600 text-center">Homes Sold</div>
          <div className="text-red-500 text-right">Price Drop</div>
        </div>

        {/* Rows */}
        {regions.map((item, index) => (
          <div
            key={item.region}
            className={`grid grid-cols-3 text-[10px] sm:text-sm px-2 sm:px-4 py-3 sm:py-4 rounded-md ${
              index % 2 === 0 ? "bg-white" : "bg-gray-50"
            } hover:bg-gray-100 transition`}
          >
            <div
              className="text-gray-900 font-medium cursor-pointer hover:underline"
              onClick={() =>
                navigate(
                  `/sold-home-search?location=${encodeURIComponent(
                    item.region
                  )}`
                )
              }
            >
              {item.region}
            </div>

            <div
              className="text-center font-semibold text-green-700 cursor-pointer hover:underline"
              onClick={() =>
                navigate(
                  `/sold-home-search?location=${encodeURIComponent(
                    item.region
                  )}`
                )
              }
            >
              {stats[item.region]?.sold ?? "Loading..."}
            </div>

            <div
              className="flex justify-end items-center gap-1 text-red-600 font-semibold cursor-pointer hover:underline"
              onClick={() =>
                navigate(
                  `/price-drop-search?location=${encodeURIComponent(
                    item.region
                  )}`
                )
              }
            >
              <ArrowDownRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {stats[item.region]?.drop ?? "Loading..."}
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

export default RegionStats;
