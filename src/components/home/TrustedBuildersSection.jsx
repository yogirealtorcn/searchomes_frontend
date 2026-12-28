import React, { useEffect, useState } from "react";

const TrustedBuildersSection = () => {
  const [builders, setBuilders] = useState([]);

  useEffect(() => {
    // Fetch random people images from an API
    fetch("https://randomuser.me/api/?results=5")
      .then((res) => res.json())
      .then((data) => {
        setBuilders(data.results);
      })
      .catch((error) => console.error("Error fetching builders:", error));
  }, []);

  return (
    <>
      <div className="bg-white py-4">
        <h2 className="md:text-4xl text-sm md:font-bold font-semibold text-center mb-2">
          Become a part of Searchomes's Exclusive Network of{" "}
          <span className="text-[#397DCD]"> Trusted Builders</span>
        </h2>
        <p className="text-center text-gray-500 mb-2 sm:text-xl text-[10px]">
          Collaborate closely with top Pre-Construction Homes and Condo
          Developers, alongside esteemed Industry Partners. Elevate your
          projects and connect with a community dedicated to excellence!
        </p>
      </div>
      {/* <div className="md:text-2xl text-xl mb-4 font-semibold text-green-500 text-center">EXCLUSIVE PRECONSTRUCTION PROJECTS</div> */}
    </>
  );
};

export default TrustedBuildersSection;
