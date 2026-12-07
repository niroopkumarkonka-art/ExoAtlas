import axios from "axios";

// In dev the Vite proxy forwards /api -> Flask (localhost:5000). Override with VITE_API_URL if needed.
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api", timeout: 60000 });
const get = (url, params) => api.get(url, { params }).then((r) => r.data);

export const getMeta = () => get("/meta");
export const getDashboard = (p) => get("/dashboard", p);
export const getPoints = (p) => get("/points", p);
export const getPlanets = (p) => get("/planets", p);
export const searchPlanets = (q, p) => get("/search", { q, ...p });
export const getPlanet = (name, p) => get(`/planet/${encodeURIComponent(name)}`, p);
export const getCompare = (names, p) => get("/compare", { names: names.join(","), ...p });
export const getPCA = () => get("/pca");
export const getClusters = (p) => get("/clusters", p);
export const getElbow = () => get("/elbow");
export const getStats = () => get("/stats");
export const getInsights = (p) => get("/insights", p);
export const classifyPlanet = (body) => api.post("/classify", body).then((r) => r.data);
export const exportUrl = (p) => `${api.defaults.baseURL}/export?${new URLSearchParams(p)}`;

export default api;
