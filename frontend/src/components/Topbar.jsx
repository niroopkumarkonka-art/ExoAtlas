import { useEffect, useRef, useState } from "react";
import { Search, Download, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "../context/AppContext";
import { searchPlanets, exportUrl } from "../services/api";
import { useDebounced } from "../hooks/useApi";
import { clusterColor } from "../utils/format";

export default function Topbar() {
  const { setSelected, cparams } = useApp();
  const [q, setQ] = useState(""), [res, setRes] = useState([]), [open, setOpen] = useState(false);
  const dq = useDebounced(q, 200), box = useRef();

  useEffect(() => {
    if (!dq) { setRes([]); return; }
    searchPlanets(dq, cparams).then(setRes).catch(() => setRes([]));
  }, [dq, cparams]);

  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); box.current?.querySelector("input").focus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex items-center gap-3">
      <div ref={box} className="relative flex-1 max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input className="input pl-10 pr-14" placeholder="Search 5,000+ exoplanets…" value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} />
        <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-500 border border-white/10 rounded px-1.5 py-0.5">Ctrl K</kbd>
        <AnimatePresence>
          {open && res.length > 0 && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="absolute z-50 mt-2 w-full glass rounded-xl overflow-hidden" style={{ background: "rgba(8,10,24,.95)" }}>
              {res.map((r) => (
                <button key={r.id} onMouseDown={() => { setSelected(r.pl_name); setQ(""); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left hover:bg-white/5">
                  <span className="w-2 h-2 rounded-full" style={{ background: clusterColor(r.cluster) }} />
                  <span className="flex-1">{r.pl_name}</span>
                  <span className="text-xs text-slate-500">{r.planet_type}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <a href={exportUrl(cparams)} className="btn btn-ghost hidden sm:inline-flex" title="Download CSV with clusters & PCs"><Download size={16} />Export CSV</a>
      <span className="hidden lg:inline-flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-2">
        <Sparkles size={13} /> NASA Exoplanet Archive
      </span>
    </div>
  );
}
