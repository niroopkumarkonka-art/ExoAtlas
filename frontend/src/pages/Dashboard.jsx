import { useMemo } from "react";
import { motion } from "framer-motion";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Float, Stars } from "@react-three/drei";
import { Globe, Layers, Activity, Sparkles, ArrowUpRight, Trophy } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, AreaChart, Area, CartesianGrid } from "recharts";
import { useApp } from "../context/AppContext";
import { useApi } from "../hooks/useApi";
import { getDashboard, getInsights, getPoints } from "../services/api";
import { Card, Stat, SectionTitle, Loader, ErrorBox, ClusterBadge, chartTooltip } from "../components/ui";
import ClusterControls from "../components/ClusterControls";
import CanvasScatter from "../components/CanvasScatter";
import PlanetMesh from "../components/PlanetMesh";
import { Orb } from "../components/PlanetCard";
import { clusterColor, TYPE_COLORS, TEMP_COLORS, fmt } from "../utils/format";

function Hero({ go }) {
  return (
    <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-3xl border border-violet-400/20 mb-8 bg-gradient-to-br from-violet-950/60 via-[#0a0b24]/70 to-cyan-950/40">
      <div className="grid md:grid-cols-2 items-center">
        <div className="p-8 md:p-12 relative z-10">
          <span className="text-[11px] tracking-[0.3em] text-violet-300">EXOPLANET INTELLIGENCE PLATFORM</span>
          <h1 className="text-4xl md:text-6xl font-bold mt-4 leading-[1.05]">Map the <span className="text-gradient">hidden families</span> of distant worlds.</h1>
          <p className="text-slate-400 mt-5 max-w-lg leading-relaxed">ExoAtlas compresses six physical properties of thousands of NASA-confirmed exoplanets into principal components, then discovers natural groups with machine-learning clustering — all explorable in 3D.</p>
          <div className="flex flex-wrap gap-3 mt-7">
            <button className="btn btn-primary" onClick={() => go("galaxy")}>Enter 3D Galaxy <ArrowUpRight size={16} /></button>
            <button className="btn btn-ghost" onClick={() => go("explorer")}>Browse planets</button>
            <button className="btn btn-ghost" onClick={() => go("lab")}>Classify your own planet</button>
          </div>
        </div>
        <div className="h-[340px] md:h-[440px]">
          <Canvas camera={{ position: [0, 0, 6.2], fov: 42 }} dpr={[1, 1.75]}>
            <ambientLight intensity={0.3} /><directionalLight position={[5, 3, 5]} intensity={2.6} />
            <Stars radius={30} count={700} factor={2.5} fade />
            <Float speed={1.6} rotationIntensity={0.15} floatIntensity={0.7}>
              <PlanetMesh name="Hero-Giant" type="Gas Giant" teq={600} radius={1.55} spin={0.1} />
            </Float>
            <Float speed={2.2} floatIntensity={1.4}><group position={[-3, 1.4, -1.5]}><PlanetMesh name="Hero-Ocean" type="Super-Earth" teq={280} radius={0.5} spin={0.3} /></group></Float>
            <Float speed={2.4} floatIntensity={1.2}><group position={[2.9, -1.6, 0.4]}><PlanetMesh name="Hero-Lava" type="Terran" teq={1400} radius={0.38} spin={0.4} /></group></Float>
            <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.5} />
          </Canvas>
        </div>
      </div>
    </motion.section>
  );
}

export default function Dashboard() {
  const { cparams, setSelected, go } = useApp();
  const dep = [cparams.algo, cparams.k, cparams.eps];
  const { data: d, error } = useApi(() => getDashboard(cparams), dep);
  const { data: pts } = useApi(() => getPoints(cparams), dep);
  const { data: ins } = useApi(() => getInsights(cparams), dep);

  const scatter = useMemo(() => pts && ({
    colors: pts.cluster.map(clusterColor),
  }), [pts]);

  return (
    <div>
      <Hero go={go} />
      <div className="mb-6"><ClusterControls /></div>
      {error && <ErrorBox error={error} />}
      {!d ? <Loader h={160} /> : (
        <>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            <Stat icon={Globe} label="Planets analysed" value={d.total_planets} color="#8b5cf6" note={`${d.dropped_rows.toLocaleString()} rows dropped (missing data)`} />
            <Stat icon={Layers} label="Clusters found" value={d.n_clusters} color="#22d3ee" note={d.algo.toUpperCase()} delay={0.08} />
            <Stat icon={Activity} label={`Variance in ${d.npc} PCs`} value={d.pca_variance * 100} decimals={1} suffix="%" color="#f472b6" note={`PC1 ${(d.pc1 * 100).toFixed(1)}% · PC2 ${(d.pc2 * 100).toFixed(1)}%`} delay={0.16} />
            <Stat icon={Sparkles} label="Habitable candidates" value={d.habitable_candidates} color="#34d399" note={d.silhouette != null ? `Silhouette score ${d.silhouette}` : "temperate & ≤2.5 R⊕"} delay={0.24} />
          </div>

          <div className="grid lg:grid-cols-3 gap-4 mb-6">
            <Card className="lg:col-span-2">
              <SectionTitle hint="Click any point to open the planet. Colour = cluster.">PCA map · PC1 vs PC2</SectionTitle>
              {pts && <CanvasScatter xs={pts.pc1} ys={pts.pc2} colors={scatter.colors} names={pts.names} xLabel="PC1" yLabel="PC2" onSelect={(i) => setSelected(pts.names[i])} height={360} />}
              <div className="flex flex-wrap gap-2 mt-3">{d.clusters.map((c) => <ClusterBadge key={c.id} id={c.id} name={`${c.name} · ${c.count}`} />)}</div>
            </Card>
            <Card>
              <SectionTitle hint="Share of planets per cluster">Cluster composition</SectionTitle>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={d.clusters} dataKey="count" nameKey="name" innerRadius={62} outerRadius={100} paddingAngle={3} stroke="none">
                    {d.clusters.map((c) => <Cell key={c.id} fill={clusterColor(c.id)} />)}
                  </Pie>
                  <Tooltip {...chartTooltip} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 text-xs">{d.clusters.map((c) => (
                <div key={c.id} className="flex justify-between"><span className="flex items-center gap-2"><i className="w-2 h-2 rounded-full" style={{ background: clusterColor(c.id) }} />{c.name}</span><b>{((c.count / d.total_planets) * 100).toFixed(1)}%</b></div>))}</div>
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-4 mb-6">
            <Card>
              <SectionTitle hint="By radius">Planet types</SectionTitle>
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={d.type_counts}><XAxis dataKey="name" stroke="#64748b" fontSize={11} /><YAxis stroke="#64748b" fontSize={11} /><Tooltip {...chartTooltip} cursor={{ fill: "rgba(255,255,255,.05)" }} />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>{d.type_counts.map((t) => <Cell key={t.name} fill={TYPE_COLORS[t.name]} />)}</Bar></BarChart>
              </ResponsiveContainer>
            </Card>
            <Card>
              <SectionTitle hint="By equilibrium temperature">Climate classes</SectionTitle>
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={d.temp_counts}><XAxis dataKey="name" stroke="#64748b" fontSize={11} /><YAxis stroke="#64748b" fontSize={11} /><Tooltip {...chartTooltip} cursor={{ fill: "rgba(255,255,255,.05)" }} />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>{d.temp_counts.map((t) => <Cell key={t.name} fill={TEMP_COLORS[t.name]} />)}</Bar></BarChart>
              </ResponsiveContainer>
            </Card>
            <Card>
              <SectionTitle hint="Host stars by spectral class">Stars</SectionTitle>
              <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={d.star_counts}><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.7} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="#ffffff10" /><XAxis dataKey="name" stroke="#64748b" fontSize={11} /><YAxis stroke="#64748b" fontSize={11} /><Tooltip {...chartTooltip} />
                  <Area dataKey="count" stroke="#a78bfa" fill="url(#sg)" strokeWidth={2} /></AreaChart>
              </ResponsiveContainer>
            </Card>
          </div>

          {d.discovery_timeline && (
            <Card className="mb-6"><SectionTitle hint="Planets discovered per year">Discovery timeline</SectionTitle>
              <ResponsiveContainer width="100%" height={220}><AreaChart data={d.discovery_timeline}><CartesianGrid stroke="#ffffff10" /><XAxis dataKey="year" stroke="#64748b" fontSize={11} /><YAxis stroke="#64748b" fontSize={11} /><Tooltip {...chartTooltip} /><Area dataKey="count" stroke="#22d3ee" fill="#22d3ee33" strokeWidth={2} /></AreaChart></ResponsiveContainer></Card>
          )}

          <div className="grid lg:grid-cols-3 gap-4">
            <Card className="lg:col-span-2">
              <SectionTitle hint="Records from the full catalogue (click to open)">Cosmic records</SectionTitle>
              <div className="grid sm:grid-cols-2 gap-3">
                {(ins || []).map((x, i) => (
                  <motion.button key={x.title} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}
                    onClick={() => setSelected(x.planet)} className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-left transition">
                    <span className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: clusterColor(x.cluster) + "28" }}><Trophy size={16} style={{ color: clusterColor(x.cluster) }} /></span>
                    <div className="min-w-0"><div className="text-[11px] text-slate-500">{x.title}</div><div className="text-sm font-medium truncate">{x.planet}</div></div>
                    <b className="ml-auto text-sm text-violet-200 whitespace-nowrap">{x.value}</b>
                  </motion.button>
                ))}
              </div>
            </Card>
            <Card>
              <SectionTitle hint="Highest Earth Similarity Index">Most Earth-like</SectionTitle>
              <div className="space-y-2.5">
                {d.top_esi.map((p, i) => (
                  <button key={p.id} onClick={() => setSelected(p.pl_name)} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/[0.07] transition text-left">
                    <span className="text-xs text-slate-500 w-4">{i + 1}</span><Orb type={p.planet_type} teq={p.pl_eqt} size={34} />
                    <div className="flex-1 min-w-0"><div className="text-sm truncate">{p.pl_name}</div><div className="text-[11px] text-slate-500">{fmt(p.pl_rade)} R⊕ · {fmt(p.pl_eqt)} K</div></div>
                    <b className="text-emerald-300 text-sm">{p.esi.toFixed(2)}</b>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
