import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Fast canvas scatter plot for thousands of points.
 * props: xs, ys, colors[], names[], logX/logY, xLabel, yLabel, onSelect(idx), highlight(idx), height
 */
export default function CanvasScatter({ xs, ys, colors, names, logX, logY, xLabel, yLabel, onSelect, highlight, height = 380 }) {
  const wrap = useRef(), cv = useRef();
  const [size, setSize] = useState({ w: 600, h: height });
  const [hover, setHover] = useState(null);
  const pad = { l: 52, r: 16, t: 14, b: 40 };

  const tx = (v) => (logX ? Math.log10(v) : v), ty = (v) => (logY ? Math.log10(v) : v);
  const proj = useMemo(() => {
    if (!xs?.length) return null;
    const X = xs.map(tx), Y = ys.map(ty);
    const mn = (a) => a.reduce((m, v) => Math.min(m, v), Infinity), mx = (a) => a.reduce((m, v) => Math.max(m, v), -Infinity);
    const [x0, x1, y0, y1] = [mn(X), mx(X), mn(Y), mx(Y)];
    return { X, Y, x0, x1, y0, y1 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [xs, ys, logX, logY]);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: height }));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [height]);

  const toPx = (x, y) => {
    const { x0, x1, y0, y1 } = proj;
    return [pad.l + ((x - x0) / (x1 - x0 || 1)) * (size.w - pad.l - pad.r),
            size.h - pad.b - ((y - y0) / (y1 - y0 || 1)) * (size.h - pad.t - pad.b)];
  };

  useEffect(() => {
    if (!proj) return;
    const c = cv.current, dpr = window.devicePixelRatio || 1;
    c.width = size.w * dpr; c.height = size.h * dpr;
    const g = c.getContext("2d"); g.scale(dpr, dpr); g.clearRect(0, 0, size.w, size.h);
    g.font = "11px Inter, sans-serif"; g.fillStyle = "#64748b"; g.strokeStyle = "rgba(255,255,255,.06)";
    for (let i = 0; i <= 5; i++) {
      const fx = proj.x0 + ((proj.x1 - proj.x0) * i) / 5, fy = proj.y0 + ((proj.y1 - proj.y0) * i) / 5;
      const [px] = toPx(fx, proj.y0), [, py] = toPx(proj.x0, fy);
      g.beginPath(); g.moveTo(px, pad.t); g.lineTo(px, size.h - pad.b); g.moveTo(pad.l, py); g.lineTo(size.w - pad.r, py); g.stroke();
      const lx = logX ? 10 ** fx : fx, ly = logY ? 10 ** fy : fy;
      g.textAlign = "center"; g.fillText(+lx.toPrecision(2), px, size.h - pad.b + 15);
      g.textAlign = "right"; g.fillText(+ly.toPrecision(2), pad.l - 6, py + 4);
    }
    g.fillStyle = "#94a3b8"; g.textAlign = "center"; g.fillText(xLabel || "", (size.w + pad.l) / 2, size.h - 6);
    g.save(); g.translate(13, size.h / 2); g.rotate(-Math.PI / 2); g.fillText(yLabel || "", 0, 0); g.restore();
    g.globalAlpha = 0.72;
    for (let i = 0; i < proj.X.length; i++) {
      const [px, py] = toPx(proj.X[i], proj.Y[i]);
      g.fillStyle = colors[i]; g.beginPath(); g.arc(px, py, 2.4, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
    const hl = highlight ?? -1;
    if (hl >= 0) {
      const [px, py] = toPx(proj.X[hl], proj.Y[hl]);
      g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(px, py, 7, 0, 6.283); g.stroke();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proj, colors, size, highlight]);

  const nearest = (e) => {
    const r = cv.current.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    let best = -1, bd = 100;
    for (let i = 0; i < proj.X.length; i++) {
      const [px, py] = toPx(proj.X[i], proj.Y[i]); const d = (px - mx) ** 2 + (py - my) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return { best, mx, my };
  };

  return (
    <div ref={wrap} className="relative w-full" style={{ height }}>
      <canvas ref={cv} style={{ width: size.w, height: size.h, cursor: hover ? "pointer" : "default" }}
        onMouseMove={(e) => { if (!proj) return; const { best, mx, my } = nearest(e); setHover(best >= 0 ? { i: best, x: mx, y: my } : null); }}
        onMouseLeave={() => setHover(null)}
        onClick={(e) => { const { best } = nearest(e); if (best >= 0 && onSelect) onSelect(best); }} />
      {hover && (
        <div className="absolute pointer-events-none px-2.5 py-1.5 rounded-lg text-xs glass" style={{ left: Math.min(hover.x + 12, size.w - 150), top: hover.y + 12 }}>
          <div className="font-medium">{names[hover.i]}</div>
        </div>
      )}
    </div>
  );
}
