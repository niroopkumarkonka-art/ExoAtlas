import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import Label from "../components/Label";
import { Plus, X, Search } from "lucide-react";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, Tooltip } from "recharts";
import { useApp } from "../context/AppContext";
import { useApi, useDebounced } from "../hooks/useApi";
import { getCompare, searchPlanets } from "../services/api";
import { Card, PageHeader, SectionTitle, ClusterBadge, chartTooltip } from "../components/ui";
import PlanetMesh from "../components/PlanetMesh";
import { FEATURE_LABELS, fmt } from "../utils/format";
import { useEffect } from "react";

const COLORS = ["#8b5cf6", "#22d3ee", "#f472b6", "#fbbf24"];
const ROWS = ["pl_rade", "pl_bmasse", "pl_eqt", "pl_orbper", "pl_orbsmax", "st_teff", "density", "gravity", "escape_velocity", "esi"];

function SizeScene({ list }) {
  // Earth reference + each planet scaled by radius (sqrt-compressed so giants fit)
  const sc = (r) => 0.28 * Math.pow(r, 0.5);
  const items = [{ pl_name: "Earth", planet_type: "Terran", pl_eqt: 270, pl_rade: 1, ref: true }, ...list];
  let x = 0; const placed = items.map((p) => { const r = sc(p.pl_rade); const pos = x + r; x += r * 2 + 1.0; return { p, r, pos }; });
  const mid = x / 2;
  return (
    <Canvas camera={{ position: [0, 0.6, Math.max(7, x * 1.05)], fov: 40 }} dpr={[1, 1.5]}>
      <ambientLight intensity={0.4} /><directionalLight position={[3, 3, 5]} intensity={2.4} />
      <Stars radius={40} count={600} factor={2.5} fade />
      {placed.map(({ p, r, pos }, idx) => (
        <group key={p.pl_name} position={[pos - mid, 0, 0]}>
          <PlanetMesh name={p.pl_name} type={p.planet_type} teq={p.pl_eqt} radius={r} spin={0.2} />
          <Label text={`${p.pl_name}${p.ref ? " (ref)" : ` · ${fmt(p.pl_rade)} R⊕`}`} position={[0, -r - 0.45 - (idx % 2) * 0.4, 0]} height={0.26} />
        </group>
      ))}
      <OrbitControls enablePan={false} minDistance={3} maxDistance={30} autoRotate autoRotateSpeed={0.3} />
    </Canvas>
  );
}

export default function Compare() {
  const { cparams, compareList, toggleCompare, setCompareList } = useApp();
  const [q, setQ] = useState(""), [res, setRes] = useState([]);
  const dq = useDebounced(q, 250);
  const { data } = useApi(() => (compareList.length ? getCompare(compareList, cparams) : Promise.resolve([])), [compareList.join("|"), cparams.algo, cparams.k, cparams.eps]);
  useEffect(() => { if (dq) searchPlanets(dq, cparams).then(setRes).catch(() => {}); else setRes([]); }, [dq, cparams]);
  const list = data || [];
  const radar = ["pl_rade", "pl_bmasse", "pl_eqt", "pl_orbper", "pl_orbsmax", "st_teff", "esi"].map((f) => {
    const row = { feature: FEATURE_LABELS[f][0] }; list.forEach((p) => { row[p.pl_name] = p.percentiles[f]; }); return row;
  });
  const demo = () => setCompareList(["Kepler-186 f", "TRAPPIST-1 e", "HD 209458 b"]);

  return (
    <div>
      <PageHeader eyebrow="SIDE BY SIDE" title="Compare Planets" subtitle="Add up to four planets (from the Explorer or search below) to compare sizes in 3D, percentile radar and every physical property."
        right={<button className="btn btn-ghost" onClick={demo}>Load example</button>} />
      <Card className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          {compareList.map((n, i) => <span key={n} className="flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full border text-sm" style={{ borderColor: COLORS[i], background: COLORS[i] + "20" }}>{n}<button onClick={() => toggleCompare(n)}><X size={14} /></button></span>)}
          {compareList.length < 4 && (
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input className="input pl-9 w-64" placeholder="Add a planet…" value={q} onChange={(e) => setQ(e.target.value)} />
              {res.length > 0 && q && (
                <div className="absolute z-30 mt-2 w-full rounded-xl overflow-hidden border border-white/10" style={{ background: "#0a0c1e" }}>
                  {res.map((r) => <button key={r.id} onClick={() => { toggleCompare(r.pl_name); setQ(""); }} className="w-full px-4 py-2 text-sm text-left hover:bg-white/5 flex items-center gap-2"><Plus size={13} />{r.pl_name}</button>)}
                </div>
              )}
            </div>
          )}
        </div>
      </Card>

      {list.length === 0 ? (
        <Card className="text-center py-16 text-slate-400">Pick at least one planet to start comparing — or <button className="underline text-violet-300" onClick={demo}>load an example</button>.</Card>
      ) : (
        <>
          <div className="grid lg:grid-cols-2 gap-4 mb-6">
            <Card className="p-0 overflow-hidden"><div className="px-5 pt-5"><SectionTitle hint="Radii are square-root compressed so giants still fit">Relative size vs. Earth</SectionTitle></div><div style={{ height: 340 }}><SizeScene list={list} /></div></Card>
            <Card>
              <SectionTitle hint="Percentile rank among all analysed planets (0–100)">Percentile radar</SectionTitle>
              <ResponsiveContainer width="100%" height={320}>
                <RadarChart data={radar}><PolarGrid stroke="#ffffff22" /><PolarAngleAxis dataKey="feature" stroke="#94a3b8" fontSize={11} /><PolarRadiusAxis domain={[0, 100]} stroke="#ffffff22" fontSize={9} />
                  {list.map((p, i) => <Radar key={p.pl_name} name={p.pl_name} dataKey={p.pl_name} stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.18} strokeWidth={2} />)}
                  <Tooltip {...chartTooltip} /><Legend wrapperStyle={{ fontSize: 11 }} /></RadarChart>
              </ResponsiveContainer>
            </Card>
          </div>
          <Card className="overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead><tr className="text-left text-slate-500 text-xs"><th className="pb-3 font-normal">Property</th>{list.map((p, i) => <th key={p.pl_name} className="pb-3 font-semibold" style={{ color: COLORS[i] }}>{p.pl_name}</th>)}</tr></thead>
              <tbody>
                <tr className="border-t border-white/5"><td className="py-2.5 text-slate-400">Cluster</td>{list.map((p) => <td key={p.pl_name}><ClusterBadge id={p.cluster} name={p.cluster_name} /></td>)}</tr>
                <tr className="border-t border-white/5"><td className="py-2.5 text-slate-400">Type / Climate</td>{list.map((p) => <td key={p.pl_name}>{p.planet_type} · {p.temp_class}</td>)}</tr>
                {ROWS.map((f) => {
                  const vals = list.map((p) => p[f]); const mx = Math.max(...vals);
                  return <tr key={f} className="border-t border-white/5"><td className="py-2.5 text-slate-400">{FEATURE_LABELS[f][0]} <span className="text-slate-600 text-xs">{FEATURE_LABELS[f][1]}</span></td>
                    {list.map((p) => <td key={p.pl_name} className={p[f] === mx && list.length > 1 ? "font-semibold text-white" : "text-slate-300"}>{fmt(p[f])}</td>)}</tr>;
                })}
                <tr className="border-t border-white/5"><td className="py-2.5 text-slate-400">Habitable candidate</td>{list.map((p) => <td key={p.pl_name}>{p.habitable_candidate ? "✦ Yes" : "No"}</td>)}</tr>
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}
