import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makePlanetTexture, planetStyle } from "../utils/planetTexture";
import { hashString } from "../utils/format";

const atmoVert = `varying vec3 vN; varying vec3 vP;
void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }`;
const atmoFrag = `varying vec3 vN; varying vec3 vP; uniform vec3 uColor; uniform float uPower;
void main(){ float f = pow(clamp(-dot(normalize(vN), normalize(-vP)) * 2.1, 0.0, 1.0), uPower); gl_FragColor = vec4(uColor, 1.0) * f * 0.95; }`;

/** Procedurally textured planet with atmosphere glow (and rings for some giants). */
export default function PlanetMesh({ name, type, teq, radius = 1, spin = 0.12, tilt = 0.3 }) {
  const ref = useRef();
  const tex = useMemo(() => makePlanetTexture(name, type, teq), [name, type, teq]);
  const style = useMemo(() => planetStyle(type, teq), [type, teq]);
  const hasRing = type === "Gas Giant" && hashString(name) % 3 === 0;
  const glow = useMemo(() => new THREE.Color(style.glow), [style]);

  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * spin; });

  return (
    <group rotation={[0, 0, tilt]}>
      <mesh ref={ref}>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshStandardMaterial map={tex} roughness={0.85} metalness={0.05}
          emissive={style.kind === "lava" ? "#ff3d00" : "#000"} emissiveMap={style.kind === "lava" ? tex : null}
          emissiveIntensity={style.kind === "lava" ? 0.55 : 0} />
      </mesh>
      <mesh scale={1.14}>
        <sphereGeometry args={[radius, 48, 48]} />
        <shaderMaterial vertexShader={atmoVert} fragmentShader={atmoFrag} side={THREE.BackSide}
          transparent blending={THREE.AdditiveBlending} depthWrite={false}
          uniforms={{ uColor: { value: glow }, uPower: { value: 2.4 } }} />
      </mesh>
      {hasRing && (
        <mesh rotation={[Math.PI / 2.4, 0, 0]}>
          <ringGeometry args={[radius * 1.45, radius * 2.3, 96]} />
          <meshBasicMaterial color="#d9c3a0" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}
