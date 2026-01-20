// API Configuration - Dynamic (Web + Mobile)
// For Web: uses localhost (http://localhost:3000)
// For Mobile: uses LAN IP from .env.local (e.g., http://192.168.0.135:3000)
export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
