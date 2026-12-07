import { useEffect, useState } from "react";
import { Filter, ChevronLeft, ChevronRight, ArrowDownUp, X } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useApi, useDebounced } from "../hooks/useApi";
import { getPlanets } from "../services/api";
import { PageHeader, Loader, ErrorBox, Card } from "../components/ui";
import ClusterControls from "../components/ClusterControls";
import PlanetCard from "../components/PlanetCard";
import { TYPES, TYPE_COLORS, TEMP_COLORS, FEATURE_LABELS } from "../utils/format";

const SORTS = ["pl_name", "pl_rade", "pl_bmasse", "pl_eqt", "pl_orbper", "pl_orbsmax", "st_teff", "esi", "density"];
const TEMPS = Object.keys(TEMP_COLORS);

export default function Explorer() {
  const { cparams } = useApp();
  const [q, setQ] = useState(""), [type, setType] = useState(""), [temp, setTemp] = useState(""), [cluster, setCluster] = useState("");
  const [hab, setHab] = useState(false), [sort, setSort] = useState("esi"), [order, setOrder] = useState("desc"), [page, setPage] = useState(1);
  const [rmin, setRmin] = useState(""), [rmax, setRmax] = useState("");
  const dq = useDebounced(q, 300), dmin = useDebounced(rmin, 400), dmax = useDebounced(rmax, 400);

  useEffect(() => setPage(1), [dq, type, temp, cluster, hab, sort, order, dmin, dmax, cparams.algo, cparams.k, cparams.eps]);
  const params = { ...cparams, q: dq, type, temp, cluster, habitable: hab ? 1 : "", sort, order, page, limit: 24,
    pl_rade_min: dmin || undefined, pl_rade_max: dmax || undefined };
  const { data, loading, error } = useApi(() => getPlanets(params), [JSON.stringify(params)]);
  const reset = () => { setQ(""); setType(""); setTemp(""); setCluster(""); setHab(false); setRmin(""); setRmax(""); };
  const active = q || type || temp || cluster || hab || rmin || rmax;

  return (
    <div>
      <PageHeader eyebrow="CATALOGUE" title="Planet Explorer" subtitle="Filter, sort and inspect every analysed exoplanet. Click a card for the full 3D profile, orbit view and similar worlds." />
      <div className="mb-4"><ClusterControls /></div>
      <Card className="mb-6 space-y-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2 text-slate-400 text-sm"><Filter size={15} />Filters</div>
          <input className="input max-w-[220px]" placeholder="Name contains…" value={q} onChange={(e) => setQ(e.target.value)} />
          <input className="input max-w-[110px]" placeholder="Min radius" value={rmin} onChange={(e) => setRmin(e.target.value)} />
          <input className="input max-w-[110px]" placeholder="Max radius" value={rmax} onChange={(e) => setRmax(e.target.value)} />
          <select className="input max-w-[170px]" value={cluster} onChange={(e) => setCluster(e.target.value)}>
            <option value="">All clusters</option>{Array.from({ length: cparams.algo === "dbscan" ? 0 : cparams.k }, (_, i) => <option key={i} value={i}>Cluster {i}</option>)}
          </select>
          <div className="flex items-center gap-2 ml-auto">
            <ArrowDownUp size={15} className="text-slate-400" />
            <select className="input max-w-[170px]" value={sort} onChange={(e) => setSort(e.target.value)}>{SORTS.map((s) => <option key={s} value={s}>{s === "pl_name" ? "Name" : FEATURE_LABELS[s][0]}</option>)}</select>
            <button className="btn btn-ghost" onClick={() => setOrder(order === "asc" ? "desc" : "asc")}>{order === "asc" ? "Asc ↑" : "Desc ↓"}</button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {TYPES.map((t) => <button key={t} className={`chip ${type === t ? "on" : ""}`} style={type === t ? { borderColor: TYPE_COLORS[t] } : {}} onClick={() => setType(type === t ? "" : t)}>{t}</button>)}
          <span className="w-px h-5 bg-white/10 mx-1" />
          {TEMPS.map((t) => <button key={t} className={`chip ${temp === t ? "on" : ""}`} onClick={() => setTemp(temp === t ? "" : t)}>{t}</button>)}
          <span className="w-px h-5 bg-white/10 mx-1" />
          <button className={`chip ${hab ? "on" : ""}`} onClick={() => setHab(!hab)}>✦ Habitable candidates</button>
          {active && <button className="chip flex items-center gap-1" onClick={reset}><X size={12} />Clear</button>}
        </div>
      </Card>

      {error && <ErrorBox error={error} />}
      <div className="text-sm text-slate-400 mb-3">{data ? `${data.total.toLocaleString()} planets` : "Loading…"}</div>
      {loading && !data ? <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">{Array.from({ length: 8 }, (_, i) => <Loader key={i} h={190} />)}</div> : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {data?.planets.map((p, i) => <PlanetCard key={p.id} p={p} i={i} />)}
        </div>
      )}
      {data && data.total === 0 && <p className="text-center text-slate-500 py-16">No planets match these filters.</p>}
      {data && data.pages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-8">
          <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={16} />Prev</button>
          <span className="text-sm text-slate-400">Page <b className="text-white">{page}</b> of {data.pages}</span>
          <button className="btn btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next<ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  );
}
