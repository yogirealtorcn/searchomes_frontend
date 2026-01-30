import React from "react";
import { FaHome } from "react-icons/fa";

const TermsAndConditions = () => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white px-6">
      
      {/* Home Icon */}
      {/* <div className="bg-orange-300 p-4 rounded-full mb-6 ">
        <FaHome className="text-4xl text-black justify-start" />
      </div> */}

      {/* Title */}
      <h1 className="md:text-4xl text-xl font-bold text-center mb-4  justify-start">Terms & Conditions</h1>

      {/* Disclaimer */}
      <h2 className="md:text-xl text-sm font-semibold mb-2">Disclaimer:</h2>
      <p className="md:text-xl text-sm text-gray-700 text-justify max-w-3xl leading-relaxed mb-6">
        All data and information set forth on this email/website regarding real property, for sale, 
        purchase, rental and/or financing, are from sources regarded as deemed reliable. No warranties are made 
        as to the accuracy of any descriptions and/or other details and such information is subject to 
        errors, omissions, changes of price, tenancies, commissions, prior sales, leases or financing, or 
        withdrawal without notice. Sqft mentioned are approximate and may be verified by consulting a 
        professional architect or engineer. Prospective buyers are advised to conduct due diligence by 
        consulting a lawyer for all the legal implications involved in the transaction of purchasing the 
        property and also take financial advice with the mortgage brokers, advisors, and lenders before 
        proceeding to purchase the property. Proper legal counsel is required with respect to all closing 
        costs, timing considerations, financing options, default provisions, zoning implications, 
        renovation considerations, and appropriate transfer taxes.
      </p>

      {/* More Text */}
      <p className="md:text-xl text-sm text-gray-700 text-justify max-w-3xl leading-relaxed mb-6">
        While selling your property at a price, time, and terms agreed to by the seller and us at the 
        onset of the listing, certain limitations apply. We collect information from you when you subscribe 
        to our newsletter, Flyers, Facebook & Instagram advertisements, Google advertisements, Youtube 
        advertisements, Radio advertisements, Website, and/or while you fill out a form or submit property 
        information. We may collect information about your computer, including your IP address, operating 
        system, and browser type using Google Analytics, to improve browsing for everyone and does not 
        identify any individual. You can learn more about how data is collected with Analytics.
      </p>
<div className="py-2">
     {/* Home Button */}
      <button className="bg-orange-300 text-black px-6 py-2 rounded-md text-lg font-semibold">
        Home
      </button>

</div>
     
    </div>
  );
};

export default TermsAndConditions;