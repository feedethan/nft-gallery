import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, OrbitControls } from "@react-three/drei";
import { NFTS } from "../data/nfts.js";
import NFTFrame from "./NFTFrame.jsx";

const TOTAL = NFTS.length;

export default function Gallery({ onSelect, autoRotate }) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ position: [0, 2.4, 0.6], fov: 55, near: 0.1, far: 100 }}
      gl={{ powerPreference: "high-performance" }}
      onPointerMissed={() => onSelect(null)}
    >
      <color attach="background" args={["#0b0d12"]} />
      <fog attach="fog" args={["#0b0d12", 14, 42]} />

      <Suspense fallback={null}>
        <Environment preset="city" />

        {/* floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <circleGeometry args={[11, 64]} />
          <meshStandardMaterial color="#171a21" roughness={0.45} metalness={0.35} />
        </mesh>

        {/* cylindrical gallery wall */}
        <mesh position={[0, 2.2, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[9.2, 9.2, 4.4, 64, 1, true]} />
          <meshStandardMaterial color="#20232c" roughness={0.85} metalness={0.1} side={2} />
        </mesh>

        {/* ring of NFT frames, two staggered rows */}
        {NFTS.map((nft, i) => (
          <NFTFrame key={nft.id} nft={nft} index={i} total={TOTAL} onSelect={onSelect} />
        ))}

        {/* lights */}
        <ambientLight intensity={0.5} />
        <directionalLight
          position={[6, 9, 4]}
          intensity={1.6}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0005}
        />
        <pointLight position={[0, 5.5, 0]} intensity={30} distance={22} decay={2} color="#9d8cff" />
        <pointLight position={[0, 1, 0]} intensity={12} distance={14} decay={2} color="#ffd9a8" />

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          target={[0, 2.2, 0]}
          minDistance={2.5}
          maxDistance={7}
          minPolarAngle={0.25}
          maxPolarAngle={1.45}
          autoRotate={autoRotate}
          autoRotateSpeed={0.6}
        />
      </Suspense>
    </Canvas>
  );
}
