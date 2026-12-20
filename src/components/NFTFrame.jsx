import { Suspense, useRef, useState } from "react";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";

/**
 * One NFT displayed as a framed picture on the gallery wall.
 * Props: nft { id, name, image }, index, total, selected, onSelect(nft)
 */
export default function NFTFrame({ nft, index, total, selected, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const drift = useRef();

  // Distribute items around a circle in two staggered rows.
  const theta = ((index % (total / 2)) / (total / 2)) * Math.PI * 2;
  const row = index >= total / 2 ? 1 : 0;
  const radius = 9;
  const y = row === 0 ? 3.05 : 1.35;
  const position = [Math.sin(theta) * radius, y, Math.cos(theta) * radius];

  useFrame((_, delta) => {
    // gentle drift out of the wall on hover/selection
    const target = hovered || selected ? 0.35 : 0;
    const z = drift.current.position.z;
    if (Math.abs(z - target) > 0.001) {
      drift.current.position.z += (target - z) * Math.min(1, delta * 10);
    }
  });

  return (
    <group position={position} rotation={[0, Math.PI + theta, 0]}>
      <group
        ref={drift}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(nft);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        <Suspense fallback={null}>
          <Frame texture={nft.image} hovered={hovered} selected={selected} />
        </Suspense>
      </group>
    </group>
  );
}

function Frame({ texture, hovered, selected }) {
  const [tex] = useTexture([texture]);

  const frameEmissive = selected ? "#8b5cf6" : hovered ? "#e8d5ff" : "#000000";
  const frameEmissiveIntensity = selected ? 0.9 : hovered ? 0.5 : 0;
  const scale = hovered || selected ? 1.1 : 1;

  return (
    <group scale={scale}>
      {/* dark backing = the frame */}
      <mesh position={[0, 0, -0.06]}>
        <planeGeometry args={[1.9, 1.9]} />
        <meshStandardMaterial
          color="#1c1f27"
          roughness={0.6}
          metalness={0.2}
          emissive={frameEmissive}
          emissiveIntensity={frameEmissiveIntensity}
        />
      </mesh>
      {/* the artwork */}
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[1.65, 1.65]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
}
