export const CLUSTER_COLORS = ["#8b5cf6", "#22d3ee", "#f472b6", "#fbbf24", "#34d399", "#60a5fa", "#fb7185", "#a3e635", "#e879f9", "#fdba74"];
export const clusterColor = (c) => (c < 0 ? "#64748b" : CLUSTER_COLORS[c % CLUSTER_COLORS.length]);
export const TYPE_COLORS = { Terran: "#34d399", "Super-Earth": "#22d3ee", "Neptune-like": "#818cf8", "Gas Giant": "#fb923c" };
export const TYPES = ["Terran", "Super-Earth", "Neptune-like", "Gas Giant"];
export const TEMP_COLORS = { Frozen: "#93c5fd", Temperate: "#4ade80", Warm: "#fde047", Hot: "#fb923c", Scorching: "#ef4444" };

export const FEATURE_LABELS = {
  pl_rade: ["Radius", "R⊕"], pl_bmasse: ["Mass", "M⊕"], pl_eqt: ["Equilibrium Temp", "K"],
  pl_orbper: ["Orbital Period", "d"], pl_orbsmax: ["Semi-major Axis", "AU"], st_teff: ["Star Temp", "K"],
  esi: ["Earth Similarity", ""], density: ["Density", "g/cm³"], gravity: ["Gravity", "m/s²"],
  escape_velocity: ["Escape Velocity", "km/s"],
};

export function fmt(v, d = 2) {
  if (v === null || v === undefined || Number.isNaN(v)) return "–";
  const a = Math.abs(v);
  if (a >= 1e6) return v.toExponential(2);
  if (a >= 1000) return Math.round(v).toLocaleString();
  if (a >= 100) return v.toFixed(0);
  if (a >= 1) return v.toFixed(d);
  if (a === 0) return "0";
  return v.toPrecision(2);
}

/** Approximate star colour (RGB) from effective temperature in K. */
export function starColor(T) {
  const t = Math.min(Math.max(T, 1500), 40000) / 100;
  const r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332);
  const g = t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * Math.pow(t - 60, -0.0755);
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305.0;
  const c = (x) => Math.round(Math.min(255, Math.max(0, x)));
  return `rgb(${c(r)}, ${c(g)}, ${c(b)})`;
}

export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const rng = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
