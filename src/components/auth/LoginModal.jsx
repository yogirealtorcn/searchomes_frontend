import React from "react";
import { FaGoogle } from "react-icons/fa";

const LoginModal = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-lg w-[350px] relative">
        {/* Close Button */}
        <button
          className="absolute top-2 right-2 text-xl cursor-pointer"
          onClick={onClose}
        >
          &times;
        </button>

        <h2 className="text-lg font-semibold text-center mb-4">Log In</h2>

        <input
          type="text"
          placeholder="Enter your email"
          className="w-full px-3 py-2 border border-gray-300 rounded-md mb-3"
        />
        <input
          type="password"
          placeholder="Enter password"
          className="w-full px-3 py-2 border border-gray-300 rounded-md mb-4"
        />

        <button className="w-full bg-red-500 text-white py-2 rounded-md hover:bg-red-600">
          Log in
        </button>

        <p className="text-sm text-center text-red-500 my-3 cursor-pointer">
          Forgot Password?
        </p>

        <div className="flex items-center my-4">
          <div className="flex-1 border-t"></div>
          <span className="px-3 text-gray-400">or</span>
          <div className="flex-1 border-t"></div>
        </div>

        <button className="w-full flex items-center justify-center gap-2 border border-gray-300 rounded-md py-2 hover:bg-gray-100">
          <FaGoogle className="text-red-500" />
          Sign in with Google
        </button>

        <p className="text-sm text-center mt-4">
          New user?{" "}
          <span className="text-red-500 cursor-pointer">Sign-up here</span>
        </p>
      </div>
    </div>
  );
};

export default LoginModal;
