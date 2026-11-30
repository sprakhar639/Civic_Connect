// All application data is served by the CivicConnect backend.
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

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
