import { motion } from "framer-motion";
import { GitCompare, Check } from "lucide-react";
import { useApp } from "../context/AppContext";
import { planetStyle } from "../utils/planetTexture";
import { ClusterBadge } from "./ui";
import { fmt, TYPE_COLORS } from "../utils/format";

export const Orb = ({ type, teq, size = 52 }) => {
  const s = planetStyle(type, teq);
  const c = s.stops;
  return (
    <div className="rounded-full shrink-0" style={{ width: size, height: size,
      background: `radial-gradient(circle at 30% 28%, ${c[c.length - 1][1]}, ${c[2]?.[1] ?? c[1][1]} 45%, ${c[0][1]} 100%)`,
      boxShadow: `0 0 ${size / 2}px ${s.glow}55, inset -${size / 6}px -${size / 8}px ${size / 3}px rgba(0,0,0,.55)` }} />
  );
};

export default function PlanetCard({ p, i = 0 }) {
  const { setSelected, toggleCompare, compareList } = useApp();
  const inCmp = compareList.includes(p.pl_name);
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03 }}
      onClick={() => setSelected(p.pl_name)} className="glass glass-hover rounded-2xl p-4 cursor-pointer group">
      <div className="flex items-start gap-3">
        <div className="group-hover:scale-110 transition-transform duration-300"><Orb type={p.planet_type} teq={p.pl_eqt} /></div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold truncate font-display">{p.pl_name}</div>
          <div className="text-xs mt-0.5" style={{ color: TYPE_COLORS[p.planet_type] }}>{p.planet_type} · {p.temp_class}</div>
        </div>
        <button title="Add to comparison" onClick={(e) => { e.stopPropagation(); toggleCompare(p.pl_name); }}
          className={`p-2 rounded-lg border transition ${inCmp ? "bg-pink-500/25 border-pink-400/60 text-pink-200" : "border-white/10 text-slate-400 hover:text-white hover:bg-white/10"}`}>
          {inCmp ? <Check size={14} /> : <GitCompare size={14} />}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-4 text-center">
        {[["Radius", fmt(p.pl_rade) + " R⊕"], ["Mass", fmt(p.pl_bmasse) + " M⊕"], ["Temp", fmt(p.pl_eqt) + " K"]].map(([l, v]) => (
          <div key={l} className="rounded-lg bg-white/[0.04] py-1.5"><div className="text-[10px] text-slate-500">{l}</div><div className="text-xs font-medium">{v}</div></div>
        ))}
      </div>
      <div className="flex items-center justify-between mt-3">
        <ClusterBadge id={p.cluster} name={p.cluster_name} />
        <div className="text-[11px] text-slate-400">ESI <b className="text-emerald-300">{p.esi.toFixed(2)}</b></div>
      </div>
    </motion.div>
  );
}
