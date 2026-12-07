import { Suspense, lazy, useEffect } from "react";
import { motion } from "framer-motion";
import { useApp } from "./context/AppContext";
import StarField from "./components/StarField";
import Sidebar, { Brand } from "./components/Sidebar";
import Topbar from "./components/Topbar";
import PlanetDrawer from "./components/PlanetDrawer";
import { Loader } from "./components/ui";

const pages = {
  overview: lazy(() => import("./pages/Dashboard")),
  galaxy: lazy(() => import("./pages/Galaxy")),
  explorer: lazy(() => import("./pages/Explorer")),
  clusters: lazy(() => import("./pages/Clusters")),
  pca: lazy(() => import("./pages/PCAAnalysis")),
  compare: lazy(() => import("./pages/Compare")),
  lab: lazy(() => import("./pages/Lab")),
  method: lazy(() => import("./pages/Method")),
};

export default function App() {
  const { page, go } = useApp();
  const Page = pages[page] || pages.overview;

  useEffect(() => {
    const onHash = () => go(window.location.hash.slice(1) || "overview");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [go]);

  return (
    <div className="nebula-bg min-h-screen">
      <StarField />
      <div className="flex">
        <aside className="hidden lg:flex flex-col w-64 shrink-0 h-screen sticky top-0 p-5 border-r border-white/[0.07] bg-black/20 backdrop-blur-md">
          <Brand />
          <p className="text-[10px] tracking-[0.25em] text-slate-600 mt-9 mb-3 px-1">WORKSPACE</p>
          <Sidebar />
          <div className="mt-auto glass rounded-xl p-3 text-[11px] text-slate-400 leading-relaxed">
            <b className="text-slate-200">ExoAtlas</b><br />Exploring &amp; Classifying Exoplanets Using PCA and Clustering
          </div>
        </aside>
        <main className="flex-1 min-w-0">
          <div className="lg:hidden sticky top-0 z-30 bg-black/60 backdrop-blur-md border-b border-white/10">
            <div className="px-4 pt-3"><Brand /></div><Sidebar mobile />
          </div>
          <div className="p-4 md:p-8 max-w-[1500px] mx-auto">
            <div className="mb-8"><Topbar /></div>
            <Suspense fallback={<Loader h={420} />}>
              <motion.div key={page} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                <Page />
              </motion.div>
            </Suspense>
            <footer className="text-center text-xs text-slate-600 mt-14 pb-4">ExoAtlas · Data: NASA Exoplanet Archive · PCA &amp; clustering with scikit-learn</footer>
          </div>
        </main>
      </div>
      <PlanetDrawer />
    </div>
  );
}
