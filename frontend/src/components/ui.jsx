import { useEffect, useRef } from "react";
import { animate, motion, useInView } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { clusterColor } from "../utils/format";

export const Card = ({ children, className = "", hover = false, delay = 0, ...rest }) => (
  <motion.div initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }}
    transition={{ duration: 0.55, delay, ease: "easeOut" }}
    className={`glass rounded-2xl ${className.includes("p-0") ? "" : "p-5"} ${hover ? "glass-hover" : ""} ${className}`} {...rest}>
    {children}
  </motion.div>
);

export const PageHeader = ({ eyebrow, title, subtitle, right }) => (
  <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-4 mb-7">
    <div>
      <p className="text-xs tracking-[0.25em] text-violet-300/80 font-medium">{eyebrow}</p>
      <h1 className="text-3xl md:text-4xl font-bold mt-2 text-gradient">{title}</h1>
      {subtitle && <p className="text-slate-400 mt-2 max-w-2xl text-sm leading-relaxed">{subtitle}</p>}
    </div>
    {right}
  </motion.div>
);

export const SectionTitle = ({ children, hint }) => (
  <div className="mb-4">
    <h3 className="font-semibold text-lg text-slate-100">{children}</h3>
    {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
  </div>
);

export function AnimatedNumber({ value, decimals = 0, suffix = "", className = "" }) {
  const ref = useRef();
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView || value == null) return;
    const c = animate(0, value, { duration: 1.6, ease: "easeOut",
      onUpdate: (v) => { if (ref.current) ref.current.textContent = v.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix; } });
    return () => c.stop();
  }, [inView, value, decimals, suffix]);
  return <span ref={ref} className={className}>0{suffix}</span>;
}

export const Stat = ({ icon: Icon, label, value, decimals = 0, suffix = "", color = "#8b5cf6", note, delay = 0 }) => (
  <Card hover delay={delay} className="relative overflow-hidden">
    <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full blur-3xl opacity-30" style={{ background: color }} />
    <div className="flex items-center justify-between relative">
      <span className="text-sm text-slate-400">{label}</span>
      <span className="p-2 rounded-lg" style={{ background: color + "22" }}><Icon size={18} style={{ color }} /></span>
    </div>
    <div className="text-3xl font-bold mt-4 font-display relative"><AnimatedNumber value={value} decimals={decimals} suffix={suffix} /></div>
    {note && <p className="text-xs text-slate-500 mt-1 relative">{note}</p>}
  </Card>
);

export const ClusterBadge = ({ id, name }) => (
  <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border"
    style={{ borderColor: clusterColor(id) + "88", background: clusterColor(id) + "22", color: "#f1f5f9" }}>
    <span className="w-2 h-2 rounded-full" style={{ background: clusterColor(id), boxShadow: `0 0 8px ${clusterColor(id)}` }} />
    {name}
  </span>
);

export const Loader = ({ h = 240 }) => <div className="skeleton w-full" style={{ height: h }} />;

export const ErrorBox = ({ error }) => (
  <div className="glass rounded-2xl p-6 border-red-500/30 flex gap-3 items-start">
    <AlertTriangle className="text-red-400 shrink-0" />
    <div>
      <p className="font-medium text-red-300">Could not reach the ExoAtlas API</p>
      <p className="text-sm text-slate-400 mt-1">{error}. Start the backend with <code className="font-mono text-violet-300">python app.py</code> inside <code className="font-mono text-violet-300">backend/</code> (port 5000).</p>
    </div>
  </div>
);

export const chartTooltip = {
  contentStyle: { background: "rgba(10,12,28,.95)", border: "1px solid rgba(255,255,255,.12)", borderRadius: 12, fontSize: 12 },
  itemStyle: { color: "#e2e8f0" }, labelStyle: { color: "#a5b4fc" },
};
