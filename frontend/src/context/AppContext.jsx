import { createContext, useContext, useMemo, useState, useCallback } from "react";

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const [algo, setAlgo] = useState("kmeans");
  const [k, setK] = useState(4);
  const [eps, setEps] = useState(0.4);
  const [selected, setSelected] = useState(null);          // planet name shown in drawer
  const [compareList, setCompareList] = useState([]);
  const [page, setPage] = useState(() => window.location.hash.slice(1) || "overview");

  const go = useCallback((p) => { window.location.hash = p; setPage(p); window.scrollTo({ top: 0 }); }, []);
  const toggleCompare = useCallback((name) =>
    setCompareList((l) => l.includes(name) ? l.filter((n) => n !== name) : l.length >= 4 ? l : [...l, name]), []);

  const cparams = useMemo(() => ({ algo, k, eps }), [algo, k, eps]);
  const value = { algo, setAlgo, k, setK, eps, setEps, cparams, selected, setSelected,
                  compareList, setCompareList, toggleCompare, page, go };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
