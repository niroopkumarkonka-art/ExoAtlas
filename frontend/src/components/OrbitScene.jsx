import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Stars } from "@react-three/drei";
import Label from "./Label";
import * as THREE from "three";
import PlanetMesh from "./PlanetMesh";
import { starColor } from "../utils/format";

// log-compress AU into a viewable radius
const orbitR = (au) => Math.min(6, Math.max(1.5, 2.3 + 1.0 * Math.log10(Math.max(au, 0.005))));

function Ring({ r, color, opacity = 0.35 }) {
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <ringGeometry args={[r - 0.012, r + 0.012, 128]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} side={THREE.DoubleSide} />
    </mesh>
  );
}

function System({ p }) {
  const orbit = useRef();
  const R = orbitR(p.pl_orbsmax);
  const speed = 1.4 / (1 + Math.log10(p.pl_orbper + 1) * 1.8);
  const col = useMemo(() => starColor(p.st_teff), [p.st_teff]);
  const pr = Math.min(0.55, Math.max(0.12, 0.14 * Math.pow(p.pl_rade, 0.55)));
  useFrame((_, dt) => { if (orbit.current) orbit.current.rotation.y += dt * speed; });
  return (
    <>
      <mesh>
        <sphereGeometry args={[0.55, 48, 48]} />
        <meshBasicMaterial color={col} />
      </mesh>
      <pointLight color={col} intensity={60} distance={30} decay={1.6} />
      <mesh scale={1.7}>
        <sphereGeometry args={[0.55, 32, 32]} />
        <meshBasicMaterial color={col} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <Ring r={orbitR(1)} color="#4ade80" opacity={0.2} />
      <Label text="1 AU (Earth)" position={[orbitR(1) + 0.9, 0, 0]} color="#86efac" height={0.26} />
      <Ring r={R} color="#a78bfa" opacity={0.55} />
      <group ref={orbit}>
        <group position={[R, 0, 0]}>
          <PlanetMesh name={p.pl_name} type={p.planet_type} teq={p.pl_eqt} radius={pr} spin={0.6} />
        </group>
      </group>
    </>
  );
}

export default function OrbitScene({ planet, height = 260 }) {
  return (
    <div style={{ height }}>
      <Canvas camera={{ position: [0, 5.5, 8.5], fov: 45 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.25} />
        <Suspense fallback={null}>
          <Stars radius={40} depth={25} count={700} factor={2.5} fade />
          <System p={planet} />
        </Suspense>
        <OrbitControls enablePan={false} minDistance={4} maxDistance={16} autoRotate autoRotateSpeed={0.35} />
      </Canvas>
    </div>
  );
}
