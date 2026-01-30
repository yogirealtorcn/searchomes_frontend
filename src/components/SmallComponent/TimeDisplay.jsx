import { useState, useEffect } from "react";

const TimeDisplay = ({ timestamp }) => {
  const [timeAgo, setTimeAgo] = useState("Just now");

  useEffect(() => {
    if (!timestamp) return;

    const getTimeAgo = () => {
      const entryTime = new Date(timestamp).getTime();
      const currentTime = new Date().getTime();
      const timeDiff = (currentTime - entryTime) / 1000; // Convert to seconds

      if (timeDiff >= 86400) {
        // More than 24 hours → Show days
        const days = Math.floor(timeDiff / 86400);
        return `${days} day${days > 1 ? "s" : ""} ago`;
      } else if (timeDiff >= 3600) {
        // More than 1 hour → Show hours
        const hours = Math.floor(timeDiff / 3600);
        return `${hours} hr${hours !== 1 ? "s" : ""} ago`;
      } else {
        // Less than 1 hour → Show minutes
        const minutes = Math.floor(timeDiff / 60);
        return `${minutes} m${minutes !== 1 ? "" : ""} ago`;
      }
    };

    setTimeAgo(getTimeAgo());

    const interval = setInterval(() => {
      setTimeAgo(getTimeAgo());
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [timestamp]);

  return (
    <span className="bg-gray-900 text-[8px] text-white px-2 py-0.5 rounded-full font-medium">
      {timeAgo}
    </span>
  );
};

export default TimeDisplay;
