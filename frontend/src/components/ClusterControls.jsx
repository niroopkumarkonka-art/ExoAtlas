import { useApp } from "../context/AppContext";

export const ALGOS = [["kmeans", "K-Means"], ["gmm", "Gaussian Mixture"], ["agglomerative", "Hierarchical (Ward)"], ["dbscan", "DBSCAN"]];

/** Algorithm + k selector shared across the whole app. */
export default function ClusterControls({ compact = false }) {
  const { algo, setAlgo, k, setK, eps, setEps } = useApp();
  return (
    <div className={`flex flex-wrap items-center gap-4 ${compact ? "" : "glass rounded-2xl p-4"}`}>
      <div className="min-w-[160px]">
        <label className="text-[11px] uppercase tracking-wider text-slate-500">Algorithm</label>
        <select className="input mt-1" value={algo} onChange={(e) => setAlgo(e.target.value)}>
          {ALGOS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      {algo !== "dbscan" ? (
        <div className="min-w-[160px] flex-1">
          <label className="text-[11px] uppercase tracking-wider text-slate-500 flex justify-between">Clusters (k) <b className="text-violet-300">{k}</b></label>
          <input type="range" className="range mt-3" min={2} max={8} value={k} onChange={(e) => setK(+e.target.value)} />
        </div>
      ) : (
        <div className="min-w-[160px] flex-1">
          <label className="text-[11px] uppercase tracking-wider text-slate-500 flex justify-between">Epsilon (ε) <b className="text-violet-300">{eps.toFixed(2)}</b></label>
          <input type="range" className="range mt-3" min={0.2} max={1.2} step={0.05} value={eps} onChange={(e) => setEps(+e.target.value)} />
        </div>
      )}
    </div>
  );
}
