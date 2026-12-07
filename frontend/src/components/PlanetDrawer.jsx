import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, GitCompare, Check, Boxes, Orbit as OrbitIcon, Sparkles } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useApi } from "../hooks/useApi";
import { getPlanet } from "../services/api";
import PlanetViewer from "./PlanetViewer";
import OrbitScene from "./OrbitScene";
import { ClusterBadge, Loader } from "./ui";
import { Orb } from "./PlanetCard";
import { FEATURE_LABELS, fmt, TYPE_COLORS } from "../utils/format";

const Bar = ({ label, pct }) => (
  <div>
    <div className="flex justify-between text-[11px] text-slate-400 mb-1"><span>{label}</span><span>{pct}th percentile</span></div>
    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
      <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9 }}
        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" />
    </div>
  </div>
);

function Body({ name }) {
  const { cparams, setSelected, toggleCompare, compareList, go } = useApp();
  const { data: p, loading, error } = useApi(() => getPlanet(name, cparams), [name, cparams.algo, cparams.k, cparams.eps]);
  if (loading && !p) return <div className="p-6 space-y-4"><Loader h={260} /><Loader h={120} /><Loader h={200} /></div>;
  if (error || !p) return <p className="p-6 text-red-300">{error}</p>;
  const inCmp = compareList.includes(p.pl_name);
  const stats = ["pl_rade", "pl_bmasse", "pl_eqt", "pl_orbper", "pl_orbsmax", "st_teff", "density", "gravity", "escape_velocity"];
  return (
    <div className="pb-10">
      <div className="relative">
        <PlanetViewer planet={p} height={270} />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#070817] to-transparent pointer-events-none" />
      </div>
      <div className="px-6 -mt-2">
        <h2 className="text-3xl font-bold font-display">{p.pl_name}</h2>
        <div className="flex flex-wrap gap-2 mt-3">
          <ClusterBadge id={p.cluster} name={p.cluster_name} />
          <span className="text-xs px-2.5 py-1 rounded-full border border-white/10" style={{ color: TYPE_COLORS[p.planet_type] }}>{p.planet_type}</span>
          <span className="text-xs px-2.5 py-1 rounded-full border border-white/10 text-slate-300">{p.temp_class}</span>
          <span className="text-xs px-2.5 py-1 rounded-full border border-white/10 text-slate-300">{p.star_class}-class star</span>
          {p.habitable_candidate && <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center gap-1"><Sparkles size={11} />Habitable-zone candidate</span>}
        </div>
        <p className="text-sm text-slate-300 leading-relaxed mt-4">{p.description.replace(/\*/g, "")}</p>

        <div className="flex gap-2 mt-5">
          <button className={`btn ${inCmp ? "btn-primary" : "btn-ghost"}`} onClick={() => toggleCompare(p.pl_name)}>{inCmp ? <Check size={15} /> : <GitCompare size={15} />}{inCmp ? "In comparison" : "Compare"}</button>
          <button className="btn btn-ghost" onClick={() => { go("galaxy"); }}><Boxes size={15} />Locate in PCA space</button>
        </div>

        <div className="mt-6 glass rounded-2xl p-4">
          <div className="flex justify-between items-center"><span className="text-sm text-slate-400">Earth Similarity Index</span>
            <span className="font-display text-2xl font-bold text-emerald-300">{p.esi.toFixed(3)}</span></div>
          <div className="h-2 rounded-full bg-white/10 mt-3 overflow-hidden">
            <motion.div initial={{ width: 0 }} animate={{ width: `${p.esi * 100}%` }} transition={{ duration: 1 }} className="h-full bg-gradient-to-r from-rose-400 via-amber-300 to-emerald-400" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-5">
          {stats.map((f) => (
            <div key={f} className="rounded-xl bg-white/[0.04] p-3">
              <div className="text-[10px] text-slate-500">{FEATURE_LABELS[f][0]}</div>
              <div className="font-semibold text-sm mt-0.5">{fmt(p[f])} <span className="text-[10px] text-slate-500 font-normal">{FEATURE_LABELS[f][1]}</span></div>
            </div>
          ))}
        </div>

        <h4 className="text-sm font-semibold mt-7 mb-3">How it ranks among all planets</h4>
        <div className="space-y-3">
          {["pl_rade", "pl_bmasse", "pl_eqt", "pl_orbper", "esi"].map((f) => <Bar key={f} label={FEATURE_LABELS[f][0]} pct={p.percentiles[f]} />)}
        </div>

        <h4 className="text-sm font-semibold mt-7 mb-1 flex items-center gap-2"><OrbitIcon size={15} />Orbital system <span className="text-[11px] font-normal text-slate-500">(log-scaled · green ring = Earth’s 1 AU)</span></h4>
        <div className="rounded-2xl overflow-hidden border border-white/10 bg-black/30"><OrbitScene planet={p} height={240} /></div>

        <h4 className="text-sm font-semibold mt-7 mb-3">Nearest neighbours in PCA space</h4>
        <div className="space-y-2">
          {p.similar.map((s) => (
            <button key={s.id} onClick={() => setSelected(s.pl_name)} className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] transition text-left">
              <Orb type={s.planet_type} teq={s.pl_eqt} size={30} />
              <div className="flex-1 min-w-0"><div className="text-sm truncate">{s.pl_name}</div><div className="text-[11px] text-slate-500">{s.planet_type} · {fmt(s.pl_rade)} R⊕ · {fmt(s.pl_eqt)} K</div></div>
              <span className="text-[11px] text-slate-500">d={s.distance}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function PlanetDrawer() {
  const { selected, setSelected } = useApp();
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSelected]);
  return (
    <AnimatePresence>
      {selected && (
        <>
          <motion.div key="bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px]" />
          <motion.aside key="panel" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 28, stiffness: 240 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-[520px] overflow-y-auto border-l border-white/10" style={{ background: "#070817" }}>
            <button onClick={() => setSelected(null)} className="absolute right-4 top-4 z-10 p-2 rounded-full bg-black/50 border border-white/10 hover:bg-white/10"><X size={18} /></button>
            <Body name={selected} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
