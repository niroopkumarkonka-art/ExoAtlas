import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend, BarChart, AreaChart, Area } from "recharts";
import { useState } from "react";
import { useApp } from "../context/AppContext";
import { useApi } from "../hooks/useApi";
import { getPCA, getPoints, getStats } from "../services/api";
import { Card, PageHeader, SectionTitle, Loader, ErrorBox, chartTooltip } from "../components/ui";
import CanvasScatter from "../components/CanvasScatter";
import Heatmap from "../components/Heatmap";
import { clusterColor, FEATURE_LABELS, fmt } from "../utils/format";

const PCS = ["PC1", "PC2", "PC3"];
const PC_COLORS = ["#f472b6", "#22d3ee", "#34d399"];

export default function PCAAnalysis() {
  const { cparams, setSelected } = useApp();
  const { data: pca, error } = useApi(getPCA, []);
  const { data: stats } = useApi(getStats, []);
  const { data: pts } = useApi(() => getPoints(cparams), [cparams.algo, cparams.k, cparams.eps]);
  const [xa, setXa] = useState("pc1"), [ya, setYa] = useState("pc2"), [hist, setHist] = useState("pl_rade");

  return (
    <div>
      <PageHeader eyebrow="DIMENSIONALITY REDUCTION" title="PCA Analysis" subtitle="Six correlated, log-scaled physical features are rotated into uncorrelated principal components ordered by the variance they explain." />
      {error && <ErrorBox error={error} />}
      {!pca ? <Loader h={300} /> : (
        <>
          <div className="grid lg:grid-cols-2 gap-4 mb-6">
            <Card>
              <SectionTitle hint="Bars = variance per component · line = cumulative">Scree plot</SectionTitle>
              <ResponsiveContainer width="100%" height={290}>
                <ComposedChart data={pca.explained}><CartesianGrid stroke="#ffffff10" /><XAxis dataKey="pc" stroke="#64748b" fontSize={11} /><YAxis stroke="#64748b" fontSize={11} unit="%" domain={[0, 100]} />
                  <Tooltip {...chartTooltip} /><Legend />
                  <Bar dataKey="variance" name="Explained variance %" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
                  <Line dataKey="cumulative" name="Cumulative %" stroke="#22d3ee" strokeWidth={3} dot={{ r: 4 }} /></ComposedChart>
              </ResponsiveContainer>
              <p className="text-xs text-slate-400 mt-2">The first <b className="text-violet-300">{pca.default_npc}</b> components retain ≥ 90% of the variance — these feed the clustering step.</p>
            </Card>
            <Card>
              <SectionTitle hint="How strongly each original feature contributes to a component">Component loadings</SectionTitle>
              <ResponsiveContainer width="100%" height={290}>
                <BarChart data={pca.loadings}><CartesianGrid stroke="#ffffff10" /><XAxis dataKey="label" stroke="#64748b" fontSize={11} /><YAxis stroke="#64748b" fontSize={11} domain={[-1, 1]} /><Tooltip {...chartTooltip} /><Legend />
                  {PCS.map((p, i) => <Bar key={p} dataKey={p} fill={PC_COLORS[i]} radius={[4, 4, 0, 0]} />)}</BarChart>
              </ResponsiveContainer>
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-4 mb-6">
            <Card className="lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <SectionTitle hint="Choose any two of the first three components">Component scatter</SectionTitle>
                <div className="flex gap-2 -mt-3">
                  <select className="input" value={xa} onChange={(e) => setXa(e.target.value)}>{["pc1", "pc2", "pc3"].map((p) => <option key={p} value={p}>X: {p.toUpperCase()}</option>)}</select>
                  <select className="input" value={ya} onChange={(e) => setYa(e.target.value)}>{["pc1", "pc2", "pc3"].map((p) => <option key={p} value={p}>Y: {p.toUpperCase()}</option>)}</select>
                </div>
              </div>
              {pts && <CanvasScatter xs={pts[xa]} ys={pts[ya]} colors={pts.cluster.map(clusterColor)} names={pts.names} xLabel={xa.toUpperCase()} yLabel={ya.toUpperCase()} onSelect={(i) => setSelected(pts.names[i])} height={380} />}
            </Card>
            <Card>
              <SectionTitle hint="Auto-generated reading of the components">Interpretation</SectionTitle>
              <ul className="space-y-3 text-sm text-slate-300 leading-relaxed">{pca.interpretation.map((t, i) => <li key={i} className="flex gap-3"><span className="w-1.5 shrink-0 rounded-full mt-1.5 h-1.5" style={{ background: PC_COLORS[i] }} />{t}</li>)}</ul>
              <table className="w-full mt-5 text-xs"><thead><tr className="text-slate-500 text-left"><th className="pb-2">PC</th><th>Eigenvalue</th><th>Var %</th></tr></thead>
                <tbody>{pca.explained.map((e) => <tr key={e.pc} className="border-t border-white/5"><td className="py-1.5">{e.pc}</td><td>{e.eigenvalue}</td><td>{e.variance}</td></tr>)}</tbody></table>
            </Card>
          </div>

          <Card className="mb-6">
            <SectionTitle hint="Pearson correlation of log10 features. Strong correlations are why PCA compresses so well.">Feature correlation matrix</SectionTitle>
            <Heatmap labels={pca.correlation.labels} matrix={pca.correlation.matrix} />
          </Card>

          {stats && (
            <div className="grid lg:grid-cols-3 gap-4">
              <Card className="lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <SectionTitle hint="Log-spaced bins">Feature distribution</SectionTitle>
                  <select className="input max-w-[200px] -mt-3" value={hist} onChange={(e) => setHist(e.target.value)}>{Object.keys(stats.histograms).map((f) => <option key={f} value={f}>{FEATURE_LABELS[f][0]}</option>)}</select>
                </div>
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={stats.histograms[hist]}><defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity={0.7} /><stop offset="100%" stopColor="#22d3ee" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid stroke="#ffffff10" /><XAxis dataKey="x" stroke="#64748b" fontSize={11} tickFormatter={(v) => +v.toPrecision(2)} /><YAxis stroke="#64748b" fontSize={11} /><Tooltip {...chartTooltip} labelFormatter={(v) => `≈ ${+v.toPrecision(3)}`} />
                    <Area type="monotone" dataKey="count" stroke="#22d3ee" fill="url(#hg)" strokeWidth={2} /></AreaChart>
                </ResponsiveContainer>
              </Card>
              <Card>
                <SectionTitle hint="After cleaning">Descriptive statistics</SectionTitle>
                <div className="text-xs overflow-x-auto"><table className="w-full"><thead><tr className="text-slate-500 text-left"><th className="pb-2">Feature</th><th>Median</th><th>Std</th><th>Max</th></tr></thead>
                  <tbody>{Object.entries(stats.describe).map(([f, s]) => <tr key={f} className="border-t border-white/5"><td className="py-1.5 pr-2">{FEATURE_LABELS[f][0]}</td><td>{fmt(s.median)}</td><td>{fmt(s.std)}</td><td>{fmt(s.max)}</td></tr>)}</tbody></table></div>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
