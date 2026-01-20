// API Configuration - Dynamic (Web + Mobile)
// Priority: explicit VITE_API_URL env → auto-detect from current hostname
// This ensures desktop (localhost) and mobile (LAN IP) both work.

const getAPIBaseURL = () => {
  // Check if explicitly set in .env.local
  if (import.meta.env.VITE_API_URL && import.meta.env.VITE_API_URL.trim()) {
    return import.meta.env.VITE_API_URL.trim();
  }
  // Auto-detect: use same host as frontend + port 3000
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const protocol = window.location.protocol.replace(':', '');
    return `${protocol}://${host}:3000`;
  }
  // Fallback (SSR/build time)
  return 'http://localhost:3000';
};

export const API_BASE_URL = getAPIBaseURL();
