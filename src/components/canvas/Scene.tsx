"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

export default function Scene() {
  return (
    <Canvas
      camera={{ position: [5, 5, 5], fov: 50 }}
      style={{ width: "100vw", height: "100vh" }}
      gl={{ antialias: false }}
      dpr={1}
    >
      <ambientLight intensity={1} />
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="red" />
      </mesh>
      <OrbitControls />
    </Canvas>
  );
}
