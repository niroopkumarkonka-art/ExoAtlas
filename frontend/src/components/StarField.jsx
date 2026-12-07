import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Sparkles } from "@react-three/drei";
import { useRef } from "react";

function Drift() {
  const g = useRef();
  useFrame((_, dt) => { if (g.current) { g.current.rotation.y += dt * 0.01; g.current.rotation.x += dt * 0.003; } });
  return (
    <group ref={g}>
      <Stars radius={90} depth={60} count={5500} factor={4} saturation={0.6} fade speed={0.8} />
      <Sparkles count={60} scale={[30, 18, 20]} size={3} speed={0.3} color="#a78bfa" opacity={0.6} />
    </group>
  );
}

/** Fixed, always-on animated space background behind the whole app. */
export default function StarField() {
  return (
    <div className="fixed inset-0 -z-10 pointer-events-none">
      <Canvas camera={{ position: [0, 0, 1] }} dpr={[1, 1.5]} gl={{ antialias: false, powerPreference: "low-power" }}>
        <Drift />
      </Canvas>
    </div>
  );
}
