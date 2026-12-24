// Local (npm run dev) uses XAMPP, live (npm run build) uses the server
export const API_BASE = import.meta.env.DEV
  ? "http://localhost/booking-system-api"
  : "https://dzitalinfo-products.com/booking-system/booking-system-api";