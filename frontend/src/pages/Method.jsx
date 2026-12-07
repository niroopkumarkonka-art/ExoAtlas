import { motion } from "framer-motion";
import { Database, Eraser, Sigma, Minimize2, Layers, ShieldCheck, Boxes } from "lucide-react";
import { Card, PageHeader } from "../components/ui";

const STEPS = [
  [Database, "1 · Data acquisition", "Six features per planet are downloaded from the NASA Exoplanet Archive (pscomppars table): radius, mass, equilibrium temperature, orbital period, semi-major axis and host-star temperature."],
  [Eraser, "2 · Cleaning", "Rows with a missing value in any of the six features are dropped, along with non-positive values and duplicate names. Derived properties (density, gravity, escape velocity, Earth Similarity Index) are computed from physics."],
  [Sigma, "3 · Log transform + scaling", "Orbital periods span 9 orders of magnitude, so every feature is log10-transformed and then standardised (zero mean, unit variance) so no variable dominates by units alone."],
  [Minimize2, "4 · PCA", "Principal Component Analysis rotates the data into uncorrelated axes. The smallest set of components that keeps ≥ 90% of the variance is used for clustering; the first three are visualised in 3D."],
  [Layers, "5 · Clustering", "K-Means, Gaussian Mixture, Ward hierarchical and DBSCAN group planets in PCA space. Clusters are ordered by median radius and named from their median physical properties."],
  [ShieldCheck, "6 · Validation", "Silhouette, Davies–Bouldin and Calinski–Harabasz scores plus an elbow/silhouette sweep over k help choose and justify the number of clusters."],
  [Boxes, "7 · Exploration & prediction", "The React + Three.js interface lets you fly through PCA space, inspect planets, compare worlds and classify brand-new hypothetical planets via the REST API."],
];

export default function Method() {
  return (
    <div>
      <PageHeader eyebrow="PROJECT PIPELINE" title="Methodology" subtitle="ExoAtlas – Exploring and Classifying Exoplanets Using PCA and Clustering: from raw catalogue to interactive discovery." />
      <div className="relative max-w-3xl">
        <div className="absolute left-[27px] top-4 bottom-4 w-px bg-gradient-to-b from-violet-500/60 via-cyan-400/40 to-transparent" />
        <div className="space-y-5">
          {STEPS.map(([Icon, t, d]) => (
            <motion.div key={t} initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ delay: 0.05 }} className="flex gap-5">
              <div className="w-14 h-14 shrink-0 rounded-2xl glass flex items-center justify-center z-10"><Icon className="text-violet-300" size={22} /></div>
              <Card hover className="flex-1"><h3 className="font-semibold text-lg">{t}</h3><p className="text-sm text-slate-400 mt-2 leading-relaxed">{d}</p></Card>
            </motion.div>
          ))}
        </div>
      </div>
      <Card className="mt-10 max-w-3xl">
        <h3 className="font-semibold text-lg mb-2">Earth Similarity Index (ESI)</h3>
        <p className="text-sm text-slate-400 leading-relaxed">ESI = ∏ (1 − |xᵢ − x₀| / (xᵢ + x₀))^(wᵢ/n) over radius, bulk density, escape velocity and temperature (equilibrium temperature is used as a proxy for surface temperature). A value of 1 is Earth-identical. It is a screening heuristic, not a measurement of habitability.</p>
      </Card>
      <Card className="mt-4 max-w-3xl">
        <h3 className="font-semibold text-lg mb-2">Limitations</h3>
        <p className="text-sm text-slate-400 leading-relaxed">The catalogue is biased toward planets easy to detect (large, close-in). Only planets with all six properties are analysed, and many masses are estimated from radii. Clusters describe statistical structure, not formal astronomical classes.</p>
      </Card>
    </div>
  );
}
