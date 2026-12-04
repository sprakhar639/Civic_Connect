// All application data is served by the CivicConnect backend.
const configuredApiUrl = import.meta.env.VITE_API_URL;

export const API_URL = configuredApiUrl || "http://localhost:5000";

const [lat, lng, zoom] = (
  import.meta.env.VITE_MAP_CENTER ?? "26.8467,80.9462,12"
)
  .split(",")
  .map(Number);

export const MAP_DEFAULTS = {
  center:
    Number.isFinite(lat) && Number.isFinite(lng)
      ? [lat, lng]
      : [26.8467, 80.9462],
  zoom: Number.isFinite(zoom) ? zoom : 12,
};
