import { useState } from "react";
import { motion } from "framer-motion";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, BarChart, Bar } from "recharts";
import { useApp } from "../context/AppContext";
import { useApi } from "../hooks/useApi";
import { getClusters, getElbow, getPoints } from "../services/api";
import { Card, PageHeader, SectionTitle, Loader, ErrorBox, ClusterBadge, chartTooltip } from "../components/ui";
import ClusterControls from "../components/ClusterControls";
import CanvasScatter from "../components/CanvasScatter";
import { Orb } from "../components/PlanetCard";
import { clusterColor, TYPES, TYPE_COLORS, fmt, FEATURE_LABELS } from "../utils/format";

const METRIC_INFO = {
  silhouette: ["Silhouette", "Higher is better (−1…1). How well each planet fits its own cluster vs. the next closest."],
  davies_bouldin: ["Davies–Bouldin", "Lower is better. Average similarity between each cluster and its most similar one."],
  calinski_harabasz: ["Calinski–Harabasz", "Higher is better. Ratio of between- to within-cluster dispersion."],
};

export default function Clusters() {
  const { cparams, setSelected, setK, algo } = useApp();
  const dep = [cparams.algo, cparams.k, cparams.eps];
  const { data, error } = useApi(() => getClusters(cparams), dep);
  const { data: elbow } = useApi(getElbow, []);
  const { data: pts } = useApi(() => getPoints(cparams), dep);
  const [active, setActive] = useState(null);
  const prof = data?.profiles || [];
  const cur = prof.find((p) => p.id === active) || prof[0];

  const radarData = data && Object.keys(prof[0]?.zscores || {}).map((f) => {
    const row = { feature: f };
    prof.forEach((p) => { row[p.name] = p.zscores[f]; });
    return row;
  });

  return (
    <div>
      <PageHeader eyebrow="UNSUPERVISED LEARNING" title="Cluster Analysis" subtitle="Compare clustering algorithms, validate the number of groups and read each cluster’s physical personality." />
      <div className="mb-6"><ClusterControls /></div>
      {error && <ErrorBox error={error} />}
      {!data ? <Loader h={300} /> : (
        <>
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            {Object.entries(METRIC_INFO).map(([key, [label, hint]], i) => (
              <Card key={key} hover delay={i * 0.07}>
                <div className="text-sm text-slate-400">{label}</div>
                <div className="text-3xl font-bold font-display mt-2 text-gradient">{data.metrics[key] != null ? fmt(data.metrics[key], 3) : "n/a"}</div>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">{hint}</p>
              </Card>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-4 mb-6">
            <Card>
              <SectionTitle hint="Pick k where the inertia curve bends and the silhouette peaks">Choosing k · elbow &amp; silhouette</SectionTitle>
              {elbow ? (
                <>
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={elbow.rows}><CartesianGrid stroke="#ffffff10" /><XAxis dataKey="k" stroke="#64748b" fontSize={11} />
                      <YAxis yAxisId="l" stroke="#8b5cf6" fontSize={11} /><YAxis yAxisId="r" orientation="right" stroke="#22d3ee" fontSize={11} domain={[0, 1]} />
                      <Tooltip {...chartTooltip} /><Legend />
                      <Line yAxisId="l" dataKey="inertia" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 4 }} name="Inertia (WCSS)" />
                      <Line yAxisId="r" dataKey="silhouette" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 4 }} name="Silhouette" /></LineChart>
                  </ResponsiveContainer>
                  <p className="text-xs text-slate-400 mt-2">Best silhouette at <b className="text-cyan-300">k = {elbow.best_k_silhouette}</b>. {algo !== "dbscan" && <button className="underline text-violet-300" onClick={() => setK(elbow.best_k_silhouette)}>Apply</button>}</p>
                </>
              ) : <Loader h={260} />}
            </Card>
            <Card>
              <SectionTitle hint="Standardised (z-score) feature means per cluster">Cluster fingerprints</SectionTitle>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={radarData}><PolarGrid stroke="#ffffff22" /><PolarAngleAxis dataKey="feature" stroke="#94a3b8" fontSize={11} /><PolarRadiusAxis stroke="#ffffff22" fontSize={9} />
                  {prof.filter((p) => p.id >= 0).map((p) => <Radar key={p.id} name={p.name} dataKey={p.name} stroke={clusterColor(p.id)} fill={clusterColor(p.id)} fillOpacity={0.16} strokeWidth={2} />)}
                  <Tooltip {...chartTooltip} /><Legend wrapperStyle={{ fontSize: 11 }} /></RadarChart>
              </ResponsiveContainer>
            </Card>
          </div>

          <Card className="mb-6">
            <SectionTitle hint="Mass–radius diagram coloured by cluster (log axes)">Mass vs. radius</SectionTitle>
            {pts && <CanvasScatter xs={pts.rade} ys={pts.bmasse} logX logY colors={pts.cluster.map(clusterColor)} names={pts.names} xLabel="Radius (R⊕)" yLabel="Mass (M⊕)" onSelect={(i) => setSelected(pts.names[i])} height={340} />}
          </Card>

          <h3 className="font-semibold text-lg mb-3">Cluster profiles</h3>
          <div className="flex flex-wrap gap-2 mb-4">{prof.map((p) => <button key={p.id} onClick={() => setActive(p.id)} className={`chip ${cur?.id === p.id ? "on" : ""}`} style={cur?.id === p.id ? { borderColor: clusterColor(p.id) } : {}}>{p.name}</button>)}</div>
          {cur && (
            <motion.div key={cur.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="grid lg:grid-cols-3 gap-4">
              <Card className="lg:col-span-1">
                <ClusterBadge id={cur.id} name={cur.name} />
                <p className="text-sm text-slate-300 mt-3">{cur.desc}</p>
                <div className="grid grid-cols-2 gap-3 mt-5">
                  {[["Planets", cur.count.toLocaleString()], ["Share", cur.share + "%"], ["Mean ESI", fmt(cur.mean_esi, 3)], ["Habitable", cur.habitable]].map(([l, v]) => (
                    <div key={l} className="rounded-xl bg-white/[0.05] p-3"><div className="text-[11px] text-slate-500">{l}</div><div className="font-semibold">{v}</div></div>))}
                </div>
                <h4 className="text-xs uppercase tracking-wider text-slate-500 mt-5 mb-2">Median properties</h4>
                <div className="space-y-1.5 text-sm">{Object.entries(cur.medians).map(([f, v]) => <div key={f} className="flex justify-between"><span className="text-slate-400">{FEATURE_LABELS[f][0]}</span><span>{fmt(v)} <span className="text-slate-500 text-xs">{FEATURE_LABELS[f][1]}</span></span></div>)}</div>
              </Card>
              <Card>
                <SectionTitle hint="Planet-type mix inside this cluster">Composition</SectionTitle>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={TYPES.map((t) => ({ name: t, count: cur.type_mix[t] }))} layout="vertical"><XAxis type="number" stroke="#64748b" fontSize={11} /><YAxis type="category" dataKey="name" stroke="#94a3b8" fontSize={11} width={90} /><Tooltip {...chartTooltip} cursor={{ fill: "rgba(255,255,255,.05)" }} />
                    <Bar dataKey="count" radius={[0, 8, 8, 0]} fill={clusterColor(cur.id)} /></BarChart>
                </ResponsiveContainer>
              </Card>
              <Card>
                <SectionTitle hint="Closest to the cluster centroid">Typical members</SectionTitle>
                <div className="space-y-2">{cur.representatives.map((p) => (
                  <button key={p.id} onClick={() => setSelected(p.pl_name)} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/[0.07] text-left transition">
                    <Orb type={p.planet_type} teq={p.pl_eqt} size={36} /><div className="flex-1"><div className="text-sm">{p.pl_name}</div><div className="text-[11px]" style={{ color: TYPE_COLORS[p.planet_type] }}>{p.planet_type}</div></div><span className="text-xs text-slate-500">{fmt(p.pl_rade)} R⊕</span></button>))}</div>
              </Card>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
