import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Line } from "@react-three/drei";
import Label from "../components/Label";
import * as THREE from "three";
import { Pause, Play, Eye, EyeOff } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useApi } from "../hooks/useApi";
import { getPoints } from "../services/api";
import { Card, PageHeader, Loader, ErrorBox } from "../components/ui";
import ClusterControls from "../components/ClusterControls";
import { clusterColor, TYPE_COLORS, TYPES, fmt } from "../utils/format";

const vert = `attribute float aSize; attribute float aAlpha; attribute vec3 aColor; varying vec3 vC; varying float vA;
uniform float uScale;
void main(){ vC = aColor; vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position,1.0);
 gl_PointSize = aSize * uScale * (260.0 / -mv.z); gl_Position = projectionMatrix * mv; }`;
const frag = `varying vec3 vC; varying float vA;
void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if (d > 0.5 || vA < 0.01) discard;
 float core = smoothstep(0.5, 0.05, d); gl_FragColor = vec4(vC * (0.6 + core), vA * (0.35 + 0.65 * core)); }`;

const COLOR_MODES = ["Cluster", "Planet type", "Temperature", "Earth similarity"];

function heat(t) { const c = new THREE.Color(); c.setHSL(0.66 - 0.66 * Math.min(1, Math.max(0, t)), 0.9, 0.58); return c; }

function Cloud({ pts, hidden, mode, size, onHover, onPick }) {
  const mat = useRef();
  const geo = useMemo(() => {
    const n = pts.names.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), al = new Float32Array(n);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      pos.set([pts.pc1[i], pts.pc3[i], pts.pc2[i]], i * 3);
      if (mode === 0) c.set(clusterColor(pts.cluster[i]));
      else if (mode === 1) c.set(TYPE_COLORS[TYPES[pts.type[i]]]);
      else if (mode === 2) c.copy(heat(1 - (Math.log10(pts.eqt[i]) - 1.8) / 2.1));
      else c.copy(heat(1 - pts.esi[i]));
      col.set([c.r, c.g, c.b], i * 3);
      sz[i] = 0.07 + 0.045 * Math.log10(1 + pts.rade[i]);
      al[i] = hidden.has(pts.cluster[i]) ? 0 : 0.95;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(sz, 1)); g.setAttribute("aAlpha", new THREE.BufferAttribute(al, 1));
    g.computeBoundingSphere();
    return g;
  }, [pts, hidden, mode]);
  useEffect(() => () => geo.dispose(), [geo]);
  const { raycaster } = useThree();
  useEffect(() => { Object.assign(raycaster.params.Points, { threshold: 0.07 }); }, [raycaster]);
  useFrame(() => { if (mat.current) mat.current.uniforms.uScale.value = size; });

  return (
    <points geometry={geo}
      onPointerMove={(e) => { const hit = e.intersections.find((h) => !hidden.has(pts.cluster[h.index])); if (hit) { e.stopPropagation(); onHover(hit.index, e.nativeEvent.offsetX, e.nativeEvent.offsetY); document.body.style.cursor = "pointer"; } }}
      onPointerOut={() => { onHover(null, 0, 0); document.body.style.cursor = "default"; }}
      onClick={(e) => { const hit = e.intersections.find((h) => !hidden.has(pts.cluster[h.index])); if (hit) { e.stopPropagation(); onPick(hit.index); } }}>
      <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} transparent depthWrite={false} blending={THREE.AdditiveBlending} uniforms={{ uScale: { value: size } }} />
    </points>
  );
}

function Centroids({ pts, hidden }) {
  const cs = useMemo(() => {
    const acc = {};
    pts.cluster.forEach((c, i) => { if (c < 0) return; (acc[c] ||= { n: 0, x: 0, y: 0, z: 0 }); const a = acc[c]; a.n++; a.x += pts.pc1[i]; a.y += pts.pc3[i]; a.z += pts.pc2[i]; });
    return Object.entries(acc).map(([c, a]) => ({ c: +c, p: [a.x / a.n, a.y / a.n, a.z / a.n] }));
  }, [pts]);
  return cs.filter((o) => !hidden.has(o.c)).map((o) => (
    <group key={o.c} position={o.p}>
      <mesh><icosahedronGeometry args={[0.16, 1]} /><meshBasicMaterial color={clusterColor(o.c)} wireframe /></mesh>
      <Label text={pts.cluster_names[o.c]} position={[0, 0.5, 0]} color="#f8fafc" border={clusterColor(o.c)} />
    </group>
  ));
}

function Axes() {
  const L = 6;
  const line = (a, b, c) => <Line points={[a, b]} color={c} transparent opacity={0.5} lineWidth={1} />;
  return (
    <group>
      {line([-L, 0, 0], [L, 0, 0], "#f472b6")}{line([0, -L / 2, 0], [0, L / 2, 0], "#34d399")}{line([0, 0, -L], [0, 0, L], "#22d3ee")}
      <Label text="PC1" position={[L + 0.5, 0, 0]} color="#f9a8d4" height={0.38} />
      <Label text="PC3" position={[0, L / 2 + 0.5, 0]} color="#6ee7b7" height={0.38} />
      <Label text="PC2" position={[0, 0, L + 0.5]} color="#67e8f9" height={0.38} />
      <gridHelper args={[12, 12, "#2a2f55", "#1a1d3a"]} position={[0, -3, 0]} />
    </group>
  );
}

function Rig({ target, controls }) {
  const goal = useRef(null);
  useEffect(() => { goal.current = target ? new THREE.Vector3(...target) : null; }, [target]);
  useFrame(() => { if (goal.current && controls.current) { controls.current.target.lerp(goal.current, 0.08); controls.current.update(); } });
  return null;
}

export default function Galaxy() {
  const { cparams, selected, setSelected } = useApp();
  const { data: pts, loading, error } = useApi(() => getPoints(cparams), [cparams.algo, cparams.k, cparams.eps]);
  const [hidden, setHidden] = useState(new Set()), [mode, setMode] = useState(0), [size, setSize] = useState(1.4), [rot, setRot] = useState(true);
  const [hover, setHoverRaw] = useState(null), [hpos, setHpos] = useState([0, 0]);
  const setHover = (i, x, y) => { setHoverRaw(i); if (i != null) setHpos([x, y]); };
  const controls = useRef();

  useEffect(() => setHidden(new Set()), [cparams.algo, cparams.k, cparams.eps]);
  const selIdx = useMemo(() => (pts && selected ? pts.names.indexOf(selected) : -1), [pts, selected]);
  const pos = (i) => [pts.pc1[i], pts.pc3[i], pts.pc2[i]];
  const clusters = pts ? Object.entries(pts.cluster_names).map(([k, v]) => [+k, v]) : [];
  const toggle = (c) => setHidden((h) => { const n = new Set(h); n.has(c) ? n.delete(c) : n.add(c); return n; });

  return (
    <div>
      <PageHeader eyebrow="PRINCIPAL COMPONENT SPACE" title="3D PCA Galaxy" subtitle="Every dot is a confirmed exoplanet projected onto its first three principal components. Drag to orbit, scroll to zoom, hover for details, click to open a planet." />
      <div className="mb-4"><ClusterControls /></div>
      {error && <ErrorBox error={error} />}
      <div className="grid xl:grid-cols-[1fr_300px] gap-4">
        <Card className="p-0 overflow-hidden relative" style={{ height: 640 }}>
          {loading || !pts ? <Loader h={640} /> : (
            <Canvas camera={{ position: [9, 5, 9], fov: 50 }} dpr={[1, 1.75]}>
              <color attach="background" args={["#04050f"]} />
              <Axes />
              <Cloud pts={pts} hidden={hidden} mode={mode} size={size} onHover={setHover} onPick={(i) => setSelected(pts.names[i])} />
              <Centroids pts={pts} hidden={hidden} />
              {selIdx >= 0 && (
                <group position={pos(selIdx)}>
                  <mesh><sphereGeometry args={[0.11, 16, 16]} /><meshBasicMaterial color="#fff" /></mesh>
                  <mesh rotation={[Math.PI / 2, 0, 0]}><ringGeometry args={[0.22, 0.25, 48]} /><meshBasicMaterial color="#fff" side={THREE.DoubleSide} /></mesh>
                  <Label text={pts.names[selIdx]} position={[0, 0.5, 0]} color="#fff" border="#fff" />
                </group>
              )}
              <OrbitControls ref={controls} enableDamping dampingFactor={0.08} autoRotate={rot && !hover} autoRotateSpeed={0.5} minDistance={2} maxDistance={30} />
              <Rig target={selIdx >= 0 ? pos(selIdx) : null} controls={controls} />
            </Canvas>
          )}
          {hover != null && pts && (
            <div className="absolute pointer-events-none glass rounded-lg px-3 py-2 text-xs whitespace-nowrap z-10" style={{ left: hpos[0] + 14, top: hpos[1] + 14, background: "rgba(8,10,28,.92)" }}>
              <div className="font-semibold">{pts.names[hover]}</div>
              <div className="text-slate-400">{pts.cluster_names[pts.cluster[hover]]} · {fmt(pts.rade[hover])} R⊕ · {fmt(pts.eqt[hover])} K</div>
            </div>
          )}
          <div className="absolute left-4 bottom-4 text-[11px] text-slate-400 glass rounded-lg px-3 py-2 pointer-events-none">{pts ? `${pts.names.length.toLocaleString()} planets · ${hidden.size ? `${hidden.size} cluster(s) hidden` : "all clusters"}` : ""}</div>
        </Card>

        <div className="space-y-4">
          <Card>
            <h4 className="text-sm font-semibold mb-3">Colour by</h4>
            <div className="flex flex-wrap gap-2">{COLOR_MODES.map((m, i) => <button key={m} className={`chip ${mode === i ? "on" : ""}`} onClick={() => setMode(i)}>{m}</button>)}</div>
            <div className="mt-5">
              <label className="text-[11px] uppercase tracking-wider text-slate-500 flex justify-between">Point size <b className="text-violet-300">{size.toFixed(1)}</b></label>
              <input type="range" min={0.5} max={3} step={0.1} value={size} onChange={(e) => setSize(+e.target.value)} className="range mt-3" />
            </div>
            <button className="btn btn-ghost mt-5 w-full justify-center" onClick={() => setRot(!rot)}>{rot ? <Pause size={15} /> : <Play size={15} />}{rot ? "Pause rotation" : "Auto-rotate"}</button>
          </Card>
          <Card>
            <h4 className="text-sm font-semibold mb-3">Clusters</h4>
            <div className="space-y-2">
              {clusters.map(([c, name]) => (
                <button key={c} onClick={() => toggle(c)} className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl border text-sm transition ${hidden.has(c) ? "opacity-40 border-white/5" : "border-white/10 bg-white/[0.04]"}`}>
                  <i className="w-3 h-3 rounded-full" style={{ background: clusterColor(c), boxShadow: `0 0 10px ${clusterColor(c)}` }} />
                  <span className="flex-1 text-left">{name}</span>{hidden.has(c) ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              ))}
            </div>
          </Card>
          <Card className="text-xs text-slate-400 leading-relaxed">
            <b className="text-slate-200">Reading the axes.</b> PC1 (pink) separates giants from small planets, PC2 (cyan) tracks heat, PC3 (green) refines orbit structure. Wireframe cubes mark cluster centroids. Selecting a planet anywhere in the app flies the camera to it.
          </Card>
        </div>
      </div>
    </div>
  );
}
