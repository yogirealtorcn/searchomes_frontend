const configuredApiBase =
  import.meta.env.VITE_BACKEND_URL || "https://searchomes-backend.onrender.com";

function devApiBase() {
  if (!import.meta.env.DEV || typeof window === "undefined") return configuredApiBase;
  const host = window.location.hostname;
  const onLan =
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host);
  if (!onLan) return configuredApiBase;
  return `http://${host}:5000`;
}

export const API_BASE_URL = devApiBase();
