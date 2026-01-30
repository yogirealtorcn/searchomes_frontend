import React, { useState } from "react";
import { BrowserRouter as Router } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { AuthProvider } from "./context/AuthContext";
import { MapFilterProvider } from "./context/MapFilterContext";
import Layout from "./Layout";

export const Backendurl = "https://backend-theta-rust-73.vercel.app"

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
