import * as THREE from "three";
import { hashString, rng } from "./format";

// ---- tiny 3D value-noise + fbm (seamless on a sphere) ----
function makeNoise(seed) {
  const rand = rng(seed);
  const perm = new Float32Array(4096).map(() => rand());
  const h = (x, y, z) => perm[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & 4095];
  const sm = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const noise = (x, y, z) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
    const c = (dx, dy, dz) => h(xi + dx, yi + dy, zi + dz);
    return lerp(
      lerp(lerp(c(0, 0, 0), c(1, 0, 0), xf), lerp(c(0, 1, 0), c(1, 1, 0), xf), yf),
      lerp(lerp(c(0, 0, 1), c(1, 0, 1), xf), lerp(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
  };
  return (x, y, z, oct = 5) => {
    let v = 0, a = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { v += a * noise(x * f, y * f, z * f); a *= 0.5; f *= 2.05; }
    return v;
  };
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const ramp = (stops, t) => {
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
      return mix(hex(c0), hex(c1), (t - t0) / (t1 - t0));
    }
  }
  return hex(stops[stops.length - 1][1]);
};

/** Look of a planet (palette + style) derived from its scientific class. */
export function planetStyle(type, teq) {
  if (type === "Gas Giant") {
    return teq > 1100
      ? { kind: "bands", glow: "#ff7a45", stops: [[0, "#2b0b05"], [0.35, "#8a2c0d"], [0.65, "#e0661f"], [1, "#ffc27a"]] }
      : { kind: "bands", glow: "#fbbf77", stops: [[0, "#6b4a2b"], [0.4, "#b88a5a"], [0.7, "#e6c79c"], [1, "#fff1d6"]] };
  }
  if (type === "Neptune-like") {
    return { kind: "bands", soft: true, glow: "#60a5fa", stops: [[0, "#0f2a6b"], [0.5, "#2f6fe0"], [0.8, "#6fb4ff"], [1, "#d6ecff"]] };
  }
  if (teq > 700) return { kind: "lava", glow: "#ff5a1f", stops: [[0, "#120805"], [0.5, "#3b1a10"], [0.75, "#7a2d12"], [1, "#d0431a"]] };
  if (teq < 180) return { kind: "rock", glow: "#bfe3ff", stops: [[0, "#9fb7cc"], [0.5, "#dfeaf5"], [1, "#ffffff"]] };
  if (teq <= 330) return { kind: "ocean", glow: "#5ab0ff", stops: [[0, "#0b2a6b"], [0.48, "#1f6fcf"], [0.52, "#3f8a3d"], [0.75, "#8a7a4a"], [1, "#f4f4f4"]] };
  return { kind: "rock", glow: "#d7a77a", stops: [[0, "#4a3426"], [0.5, "#9b6f4b"], [1, "#d8b58d"]] };
}

const cache = new Map();

export function makePlanetTexture(name, type, teq, w = 512, h = 256) {
  const key = `${name}|${type}|${Math.round(teq / 50)}`;
  if (cache.has(key)) return cache.get(key);
  const style = planetStyle(type, teq);
  const fbm = makeNoise(hashString(name));
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const lat = (y / h - 0.5) * Math.PI;
    for (let x = 0; x < w; x++) {
      const lon = (x / w) * Math.PI * 2;
      const px = Math.cos(lat) * Math.cos(lon), py = Math.sin(lat), pz = Math.cos(lat) * Math.sin(lon);
      let t;
      if (style.kind === "bands") {
        const warp = fbm(px * 3, py * 3, pz * 3, 4) * (style.soft ? 0.6 : 1.6);
        t = 0.5 + 0.5 * Math.sin(py * (style.soft ? 7 : 16) + warp * 6) * (0.7 + 0.3 * fbm(px * 6, py * 1.5, pz * 6, 3));
      } else if (style.kind === "lava") {
        const n = fbm(px * 3, py * 3, pz * 3, 6);
        const crack = Math.abs(fbm(px * 6 + 9, py * 6, pz * 6, 4) - 0.5) < 0.035 ? 1 : 0;
        t = Math.min(1, n * 0.8 + crack * 0.55);
      } else {
        t = fbm(px * 2.6, py * 2.6, pz * 2.6, 6);
        if (style.kind === "ocean") t = Math.min(1, t + (Math.abs(py) > 0.9 ? 0.5 : 0));
      }
      const [r, g, b] = ramp(style.stops, t);
      const i = (y * w + x) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}
