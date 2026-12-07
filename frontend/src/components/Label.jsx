import { useEffect, useMemo } from "react";
import * as THREE from "three";

/** Canvas-texture text sprite (avoids DOM overlays inside the WebGL canvas). */
export default function Label({ text, position = [0, 0, 0], color = "#e2e8f0", bg = "rgba(6,8,24,.82)", border = "rgba(255,255,255,.25)", height = 0.34 }) {
  const { tex, aspect } = useMemo(() => {
    const dpr = 2, fs = 26 * dpr, padX = 16 * dpr, h = 44 * dpr;
    const c = document.createElement("canvas"), g = c.getContext("2d");
    g.font = `500 ${fs}px Inter, system-ui, sans-serif`;
    const w = Math.ceil(g.measureText(text).width + padX * 2);
    c.width = w; c.height = h;
    g.font = `500 ${fs}px Inter, system-ui, sans-serif`;
    g.fillStyle = bg; g.strokeStyle = border; g.lineWidth = 2 * dpr;
    const r = h / 2; g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, r); g.fill(); g.stroke();
    g.fillStyle = color; g.textBaseline = "middle"; g.fillText(text, padX, h / 2 + 1);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return { tex: t, aspect: w / h };
  }, [text, color, bg, border]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <sprite position={position} scale={[height * aspect, height, 1]} renderOrder={10}>
      <spriteMaterial map={tex} transparent depthTest={false} />
    </sprite>
  );
}
