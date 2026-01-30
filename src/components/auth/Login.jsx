import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader } from "lucide-react";
import { motion } from "framer-motion";
import axios from "axios";
import { toast } from "react-toastify";
import { Backendurl } from "../../App";
import { useAuth } from "../../context/AuthContext";

const Login = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [activeTab, setActiveTab] = useState("email");

  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post(
        `${Backendurl}/api/users/login`,
        formData
      );
      if (response.data.success) {
        await login(response.data.token, response.data.user);
        toast.success("Login successful!");
        navigate("/");
      } else {
        toast.error(response.data.message);
      }
    } catch (err) {
      toast.error("An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f6f6] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm bg-white rounded-xl p-6 sm:p-8 shadow-md"
      >
        <h2 className="text-2xl font-semibold text-center text-gray-900 mb-4">
          Log in to your account
        </h2>

        {/* Tabs */}
        <div className="flex justify-between mb-4 border-b border-gray-200">
          <button
            className={`w-1/2 text-center py-2 font-medium transition-all ${
              activeTab === "email"
                ? "text-red-500 border-b-2 border-red-400"
                : "text-gray-500"
            }`}
            onClick={() => setActiveTab("email")}
          >
            Email
          </button>
          <button
            className={`w-1/2 text-center py-2 font-medium transition-all ${
              activeTab === "phone"
                ? "text-red-500 border-b-2 border-red-400"
                : "text-gray-500"
            }`}
            onClick={() => setActiveTab("phone")}
          >
            Mobile Phone
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type={activeTab === "email" ? "email" : "tel"}
            name={activeTab === "email" ? "email" : "phone"}
            placeholder={
              activeTab === "email"
                ? "John@gmail.com"
                : "Enter mobile number"
            }
            value={activeTab === "email" ? formData.email : ""}
            onChange={handleChange}
            required
            className="w-full border border-gray-300 rounded-md px-4 py-2 text-sm focus:ring-2 focus:ring-red-300 outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-400 hover:bg-red-500 text-white py-2 rounded-md transition-all font-semibold"
          >
            {loading ? (
              <Loader className="w-5 h-5 animate-spin mx-auto" />
            ) : (
              "Login"
            )}
          </button>
        </form>

        {/* Google Auth */}
        <div className="mt-4 text-center">
          <button className="w-full border border-gray-300 py-2 rounded-md flex items-center justify-center gap-2 text-sm hover:bg-gray-100 transition">
            <img
              src="https://developers.google.com/identity/images/g-logo.png"
              className="w-4 h-4"
              alt="Google"
            />
            Sign in with Google
          </button>
        </div>

        {/* Sign Up */}
        <p className="text-center text-sm mt-6">
          New user?{" "}
          <Link
            to="/signup"
            className="text-red-500 font-semibold hover:underline"
          >
            Sign-up here
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Login;
