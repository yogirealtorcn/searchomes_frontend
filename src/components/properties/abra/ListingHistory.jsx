import { useState } from "react";

const listingHistory = ({ listingHistory }) => {
  const [activeTab, setActiveTab] = useState("history");

  return (
    <div className="bg-white p-4 shadow-md rounded-lg">
      {/* Property Summary */}
      <div className="flex justify-between items-center border-b pb-2">
        <div className="flex gap-6">
          <div className="flex items-center gap-2">
            <img src="/bed-icon.svg" alt="Bedrooms" className="w-6 h-6" />
            <span className="text-sm font-semibold">3 Bedrooms</span>
          </div>
          <div className="flex items-center gap-2">
            <img src="/bath-icon.svg" alt="Bathrooms" className="w-6 h-6" />
            <span className="text-sm font-semibold">2 Bathrooms</span>
          </div>
          <div className="flex items-center gap-2">
            <img src="/garage-icon.svg" alt="Garage" className="w-6 h-6" />
            <span className="text-sm font-semibold">1 Garage</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex mt-4 border-b">
        <button
          className={`py-2 px-4 text-sm font-semibold ${
            activeTab === "history"
              ? "border-b-2 border-teal-500 text-teal-500"
              : "text-gray-500"
          }`}
          onClick={() => setActiveTab("history")}
        >
          Listing History
        </button>
        <button
          className={`py-2 px-4 text-sm font-semibold ${
            activeTab === "price"
              ? "border-b-2 border-teal-500 text-teal-500"
              : "text-gray-500"
          }`}
          onClick={() => setActiveTab("price")}
        >
          Price Changes (0)
        </button>
      </div>

      {/* Listing History Tab */}
      {activeTab === "history" && (
        <div className="mt-4">
          <p className="text-sm text-gray-600">
            Buy/sell history for <strong>3445 Sheppard Ave. East, Scarborough</strong> (Condo Townhouse)
          </p>
          <div className="overflow-x-auto mt-2">
            <table className="min-w-full border rounded-lg">
              <thead>
                <tr className="bg-gray-100 text-gray-700 text-sm">
                  <th className="py-2 px-4 text-left">Date Start</th>
                  <th className="py-2 px-4 text-left">Date End</th>
                  <th className="py-2 px-4 text-left">Price</th>
                  <th className="py-2 px-4 text-left">Event</th>
                  <th className="py-2 px-4 text-left">Listing ID</th>
                </tr>
              </thead>
              <tbody>
                {listingHistory.length > 0 ? (
                  listingHistory.map((item, index) => (
                    <tr key={index} className="border-t">
                      <td className="py-2 px-4">{item.dateStart || "N/A"}</td>
                      <td className="py-2 px-4">{item.dateEnd || "N/A"}</td>
                      <td className="py-2 px-4">${item.price.toLocaleString()}</td>
                      <td className="py-2 px-4">{item.event || "N/A"}</td>
                      <td className="py-2 px-4">{item.listingId || "N/A"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="text-center py-4 text-gray-500">
                      No history available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Price Changes Tab */}
      {activeTab === "price" && (
        <div className="mt-4 text-center text-gray-500">
          No price changes recorded.
        </div>
      )}
    </div>
  );
};

export default listingHistory;
