import { useState } from "react";
import { motion } from "framer-motion";
import { FlaskConical, Rocket, RotateCcw } from "lucide-react";
import { useApp } from "../context/AppContext";
import { classifyPlanet } from "../services/api";
import { Card, PageHeader, SectionTitle, ClusterBadge } from "../components/ui";
import PlanetViewer from "../components/PlanetViewer";
import { Orb } from "../components/PlanetCard";
import { fmt, FEATURE_LABELS, TYPE_COLORS } from "../utils/format";

const FIELDS = [
  ["pl_rade", 0.3, 25, 0.1, "Radius"], ["pl_bmasse", 0.1, 4000, 0.1, "Mass"], ["pl_eqt", 50, 3500, 10, "Equilibrium temperature"],
  ["pl_orbper", 0.2, 5000, 0.1, "Orbital period"], ["pl_orbsmax", 0.01, 10, 0.01, "Semi-major axis"], ["st_teff", 2500, 9000, 50, "Host-star temperature"],
];
const PRESETS = {
  "Earth twin": { pl_rade: 1, pl_bmasse: 1, pl_eqt: 255, pl_orbper: 365, pl_orbsmax: 1, st_teff: 5772 },
  "Hot Jupiter": { pl_rade: 13, pl_bmasse: 320, pl_eqt: 1500, pl_orbper: 3, pl_orbsmax: 0.04, st_teff: 6000 },
  "Mini-Neptune": { pl_rade: 2.7, pl_bmasse: 8, pl_eqt: 450, pl_orbper: 30, pl_orbsmax: 0.2, st_teff: 4800 },
  "Lava world": { pl_rade: 1.6, pl_bmasse: 5, pl_eqt: 2200, pl_orbper: 0.8, pl_orbsmax: 0.015, st_teff: 5500 },
};

export default function Lab() {
  const { cparams, setSelected } = useApp();
  const [v, setV] = useState(PRESETS["Earth twin"]);
  const [out, setOut] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState(null);

  const run = async (vals = v) => {
    setBusy(true); setErr(null);
    try { setOut(await classifyPlanet({ ...vals, algo: cparams.algo, k: cparams.k })); } catch (e) { setErr(e.response?.data?.error || e.message); }
    setBusy(false);
  };
  const preset = (n) => { setV(PRESETS[n]); run(PRESETS[n]); };

  return (
    <div>
      <PageHeader eyebrow="INTERACTIVE MODEL" title="Classifier Lab" subtitle="Design a hypothetical planet. The backend projects it into the fitted PCA space, assigns it to the nearest cluster and finds its closest real-world lookalikes." />
      <div className="grid lg:grid-cols-[380px_1fr] gap-4">
        <Card>
          <div className="flex flex-wrap gap-2 mb-5">{Object.keys(PRESETS).map((n) => <button key={n} className="chip" onClick={() => preset(n)}>{n}</button>)}</div>
          <div className="space-y-5">
            {FIELDS.map(([f, min, max, step, label]) => (
              <div key={f}>
                <div className="flex justify-between text-xs mb-1.5"><span className="text-slate-400">{label}</span>
                  <span className="flex items-center gap-1"><input className="bg-transparent text-right w-20 outline-none text-violet-200 font-mono" type="number" step={step} value={v[f]} onChange={(e) => setV({ ...v, [f]: +e.target.value })} /><span className="text-slate-500">{FEATURE_LABELS[f][1]}</span></span></div>
                <input type="range" className="range" min={Math.log10(min)} max={Math.log10(max)} step={0.01} value={Math.log10(Math.max(v[f], min))} onChange={(e) => setV({ ...v, [f]: +(10 ** +e.target.value).toPrecision(3) })} />
              </div>
            ))}
          </div>
          <div className="flex gap-3 mt-6">
            <button className="btn btn-primary flex-1 justify-center" onClick={() => run()} disabled={busy}><Rocket size={16} />{busy ? "Analysing…" : "Classify planet"}</button>
            <button className="btn btn-ghost" onClick={() => { setV(PRESETS["Earth twin"]); setOut(null); }}><RotateCcw size={16} /></button>
          </div>
          {err && <p className="text-red-300 text-sm mt-3">{err}</p>}
        </Card>

        {!out ? (
          <Card className="flex flex-col items-center justify-center text-center text-slate-400 min-h-[420px]">
            <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 4 }}><FlaskConical size={54} className="text-violet-400" /></motion.div>
            <p className="mt-4 max-w-sm">Set the six physical properties, or choose a preset, then press <b className="text-white">Classify planet</b>.</p>
          </Card>
        ) : (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4">
            <Card className="p-0 overflow-hidden">
              <div className="grid md:grid-cols-[260px_1fr]">
                <PlanetViewer planet={{ pl_name: "Hypothetical Planet", planet_type: out.planet_type, pl_eqt: v.pl_eqt }} height={260} />
                <div className="p-6">
                  <ClusterBadge id={out.cluster} name={out.cluster_info.name} />
                  <h3 className="text-2xl font-bold mt-3 font-display" style={{ color: TYPE_COLORS[out.planet_type] }}>{out.planet_type} · {out.temp_class}</h3>
                  <p className="text-sm text-slate-300 mt-3 leading-relaxed">{out.description.replace(/\*/g, "")}</p>
                  <div className="grid grid-cols-4 gap-2 mt-4 text-center">
                    {[["ESI", out.esi.toFixed(3)], ["Density", fmt(out.density)], ["Gravity", fmt(out.gravity)], ["Vesc", fmt(out.escape_velocity)]].map(([l, x]) => <div key={l} className="rounded-lg bg-white/[0.05] py-2"><div className="text-[10px] text-slate-500">{l}</div><div className="font-semibold text-sm">{x}</div></div>)}
                  </div>
                  {out.habitable_candidate && <p className="mt-3 text-emerald-300 text-sm">✦ Falls inside the habitable-zone candidate window.</p>}
                </div>
              </div>
            </Card>
            <Card>
              <SectionTitle hint={`PC coordinates: ${out.pc.slice(0, 3).join(", ")}`}>Closest real exoplanets</SectionTitle>
              <div className="grid sm:grid-cols-2 gap-2">{out.similar.map((s) => (
                <button key={s.id} onClick={() => setSelected(s.pl_name)} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-left transition"><Orb type={s.planet_type} teq={s.pl_eqt} size={34} /><div className="flex-1 min-w-0"><div className="text-sm truncate">{s.pl_name}</div><div className="text-[11px] text-slate-500">{s.cluster_name}</div></div><span className="text-[11px] text-slate-500">d={s.distance}</span></button>))}</div>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}
