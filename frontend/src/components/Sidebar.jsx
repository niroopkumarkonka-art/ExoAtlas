import { motion } from "framer-motion";
import { Orbit, LayoutDashboard, Telescope, Boxes, Layers, ChartScatter, GitCompare, FlaskConical, BookOpen } from "lucide-react";
import { useApp } from "../context/AppContext";

export const NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "galaxy", label: "3D PCA Galaxy", icon: Boxes },
  { id: "explorer", label: "Planet Explorer", icon: Telescope },
  { id: "clusters", label: "Clusters", icon: Layers },
  { id: "pca", label: "PCA Analysis", icon: ChartScatter },
  { id: "compare", label: "Compare", icon: GitCompare },
  { id: "lab", label: "Classifier Lab", icon: FlaskConical },
  { id: "method", label: "Methodology", icon: BookOpen },
];

export default function Sidebar({ mobile = false }) {
  const { page, go, compareList } = useApp();
  return (
    <nav className={mobile ? "flex gap-1 overflow-x-auto px-2 py-2" : "flex flex-col gap-1.5"}>
      {NAV.map((n) => {
        const on = page === n.id, Icon = n.icon;
        return (
          <button key={n.id} onClick={() => go(n.id)}
            className={`relative flex items-center gap-3 rounded-xl text-sm transition whitespace-nowrap ${mobile ? "px-3 py-2" : "px-3.5 py-2.5"} ${on ? "text-white" : "text-slate-400 hover:text-white hover:bg-white/5"}`}>
            {on && <motion.span layoutId={mobile ? "navm" : "nav"} className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-600/35 to-cyan-500/15 border border-violet-400/30" />}
            <Icon size={17} className="relative" />
            <span className="relative">{n.label}</span>
            {n.id === "compare" && compareList.length > 0 && (
              <span className="relative ml-auto text-[10px] bg-pink-500/80 rounded-full px-1.5 py-0.5">{compareList.length}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

export const Brand = () => (
  <div className="flex items-center gap-3">
    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 18, ease: "linear" }}
      className="p-2 rounded-xl bg-gradient-to-br from-violet-500/30 to-cyan-400/20 border border-violet-400/30">
      <Orbit className="text-violet-300" size={22} />
    </motion.div>
    <div>
      <div className="font-display font-bold text-lg leading-none">ExoAtlas</div>
      <div className="text-[10px] tracking-[0.2em] text-slate-500 mt-1">PCA · CLUSTERING</div>
    </div>
  </div>
);
