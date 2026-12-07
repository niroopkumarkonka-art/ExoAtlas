import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import PlanetMesh from "./PlanetMesh";

export default function PlanetViewer({ planet, height = 280, stars = true, zoom = false, className = "" }) {
  return (
    <div style={{ height }} className={className}>
      <Canvas camera={{ position: [0, 0, 3.6], fov: 45 }} dpr={[1, 1.75]}>
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 2, 4]} intensity={2.4} />
        <Suspense fallback={null}>
          {stars && <Stars radius={30} depth={20} count={900} factor={2.5} fade speed={0.6} />}
          <PlanetMesh name={planet.pl_name} type={planet.planet_type} teq={planet.pl_eqt} />
        </Suspense>
        <OrbitControls enablePan={false} enableZoom={zoom} autoRotate autoRotateSpeed={0.6} />
      </Canvas>
    </div>
  );
}
