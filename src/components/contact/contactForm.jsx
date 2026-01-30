import React, { useState } from "react";
import { FaHome } from "react-icons/fa";
import { Link } from "react-router";

const ContactForm = () => {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    realtorStatus: "No",
    message: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log("Submitted Data:", formData);
    alert("Form submitted successfully!");
  };

  return (
    // <div className="flex flex-col items-center min-h-screen sm:p-6 bg-gray-50">
    //   <img
    //      src="https://cdn-icons-png.flaticon.com/512/69/69524.png"
    //     alt="Agent"
    //     className="rounded-full mb-4 w-24 shadow-lg"
    //   />

    //   <h1 className="text-2xl font-bold text-gray-900 text-center">
    //     Looking to buy a <span className="text-orange-300">New Home?</span>
    //   </h1>

    //   <p className="text-gray-500 text-center mb-6">
    //     Don't know where to start? Contact Searchomes now!
    //   </p>

    //   <form
    //     onSubmit={handleSubmit}
    //     className="w-full max-w-md bg-white shadow-md rounded-lg p-6 space-y-4"
    //   >
    //     <input
    //       type="text"
    //       name="fullName"
    //       placeholder="Full Name"
    //       value={formData.fullName}
    //       onChange={handleChange}
    //       className="w-full px-4 py-2 border rounded-md outline-none focus:ring-2 focus:ring-orange-300"
    //       required
    //     />

    //     <div className="flex gap-4">
    //       <input
    //         type="email"
    //         name="email"
    //         placeholder="Your email"
    //         value={formData.email}
    //         onChange={handleChange}
    //         className="flex-1 px-4 py-2 border rounded-md outline-none focus:ring-2 focus:ring-orange-300"
    //         required
    //       />

    //     </div>
    //     <div className="flex gap-4">
    //     <input
    //         type="tel"
    //         name="phone"
    //         placeholder="Phone"
    //         value={formData.phone}
    //         onChange={handleChange}
    //         className="flex-1 px-4 py-2 border rounded-md outline-none focus:ring-2 focus:ring-orange-300"
    //         required
    //       />
    //     </div>

    //     <select
    //       name="realtorStatus"
    //       value={formData.realtorStatus}
    //       onChange={handleChange}
    //       className="w-full px-4 py-2 border rounded-md outline-none focus:ring-2 focus:ring-orange-300"
    //     >
    //       <option value="No">No</option>
    //       <option value="Yes">Yes</option>
    //     </select>

    //     <textarea
    //       name="message"
    //       placeholder="Enter your message"
    //       value={formData.message}
    //       onChange={handleChange}
    //       className="w-full px-4 py-2 border rounded-md outline-none focus:ring-2 focus:ring-orange-300 "
    //       rows="4"
    //     ></textarea>

    //     <p className="text-xs text-gray-500 text-center">
    //       I agree to receive marketing and customer service calls and text
    //       messages from Searchomes Technologies. Consent is not a condition of
    //       purchase. Msg/data rates may apply. Reply STOP to unsubscribe.
    //       <a href="#" className="text-orange-300 underline">
    //         Privacy Policy
    //       </a>{" "}
    //       &
    //       <a href="#" className="text-orange-300 underline">
    //         {" "}
    //         Terms of Service
    //       </a>
    //       .
    //     </p>

    //     <button
    //       type="submit"
    //       className="w-full bg-orange-300 text-white py-2 rounded-md hover:bg-orange-400 transition"
    //     >
    //       Contact now
    //     </button>
    //   </form>
    // </div>

    <div className="flex flex-col items-center justify-center min-h-screen font-[Inter,sans-serif] p-0">
      <div className="bg-white p-8 rounded-lg  w-full max-w-md">
        {/* <div className="flex justify-start mb-4">
        <div className="bg-orange-300 p-4 rounded-full">
          <FaHome className="text-4xl text-black" />
        </div>
      </div> */}
        <h2 className="md:text-2xl text-xl text-start mb-2">Looking to Buy a New Home ?</h2>
        <p className="text-start text-black-600 mb-4">
          Get access to exclusive details
        </p>

        <form>
          <label className="block font-medium">Name</label>
          <div className="flex space-x-2 mb-4">
            <input
              type="text"
              placeholder="John"
              className="w-1/2 p-2 border rounded"
            />
            <input
              type="text"
              placeholder="Williams"
              className="w-1/2 p-2 border rounded"
            />
          </div>

          <label className="block font-medium">Email Address</label>
          <input
            type="email"
            placeholder="John.williams@gmail.com"
            className="w-full p-2 border rounded mb-4"
          />

          <label className="block font-medium">Phone No</label>
          <input
            type="text"
            placeholder="3767837738"
            className="w-full p-2 border rounded mb-4"
          />

          <div className="mb-4">
            <label className="flex items-center space-x-2">
              <input type="checkbox" className="w-4 h-4" />
              <span>I'm a Realtor</span>
            </label>
            <label className="flex items-center space-x-2 mt-2">
              <input type="checkbox" className="w-4 h-4" />
              <span>I'm working with Realtor</span>
            </label>
            <p className="text-xs text-gray-500 mt-2">
              Please confirm the checkbox as we do not represent the clients
              having their designated realtors. We also do not co-operate with
              the realtors.
            </p>
          </div>

          <label className="flex items-center space-x-2 mb-4">
            <input type="checkbox" className="w-4 h-4" />
            <span className="text-sm">
              By clicking, you are confirming that you have read, understood and
              agree with our
              <Link to="/term-and-condition" className="text-orange-500 underline">
                {" "}
                terms & condition{" "}
              </Link>{" "}
              and
              <Link to="/privacy-policy" className="text-orange-500 underline">
                {" "}
                privacy policy
              </Link>
              .
            </span>
          </label>

          <button
            type="submit"
            className="w-full bg-orange-300 text-white p-2 rounded cursor-not-allowed"
            disabled
          >
            Register
          </button>
        </form>
      </div>
    </div>
  );
};

export default ContactForm;
