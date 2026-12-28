import { BrowserRouter as Router } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./components/properties/interestToast.css";
import { AuthProvider } from "./context/AuthContext";
import { MapFilterProvider } from "./context/MapFilterContext";
import Layout from "./Layout";
import { API_BASE_URL } from "./config";

export const Backendurl = API_BASE_URL;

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
