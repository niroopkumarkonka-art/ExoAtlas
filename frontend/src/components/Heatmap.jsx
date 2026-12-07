import { motion } from "framer-motion";

const color = (v) => (v >= 0 ? `rgba(139,92,246,${0.12 + Math.abs(v) * 0.88})` : `rgba(34,211,238,${0.12 + Math.abs(v) * 0.88})`);

export default function Heatmap({ labels, matrix, digits = 2 }) {
  const n = labels.length;
  return (
    <div className="overflow-x-auto">
      <div className="inline-grid gap-1" style={{ gridTemplateColumns: `70px repeat(${n}, minmax(52px, 1fr))` }}>
        <div />
        {labels.map((l) => <div key={l} className="text-[11px] text-slate-400 text-center pb-1">{l}</div>)}
        {matrix.map((row, i) => (
          <div key={i} className="contents">
            <div className="text-[11px] text-slate-400 flex items-center">{labels[i]}</div>
            {row.map((v, j) => (
              <motion.div key={j} initial={{ opacity: 0, scale: 0.6 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
                transition={{ delay: (i + j) * 0.03 }} title={`${labels[i]} × ${labels[j]} = ${v}`}
                className="h-11 rounded-md flex items-center justify-center text-[11px] font-mono text-white/90"
                style={{ background: color(v) }}>{v.toFixed(digits)}</motion.div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
