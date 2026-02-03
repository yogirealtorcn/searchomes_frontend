import React, { useState } from "react";
import { BrowserRouter as Router } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { AuthProvider } from "./context/AuthContext";
import { MapFilterProvider } from "./context/MapFilterContext";
import Layout from "./Layout";

export const Backendurl =
  import.meta.env.VITE_BACKEND_URL || "https://searchomes-backend.onrender.com";

const App = () => {
  return (
    <AuthProvider>
      <MapFilterProvider>
        <Router>
          <Layout />
          <ToastContainer />
        </Router>
      </MapFilterProvider>
    </AuthProvider>
  );
};

export default App;
