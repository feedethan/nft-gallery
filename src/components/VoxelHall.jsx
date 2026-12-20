import { useMemo } from "react";
import { makeTexture, wallPattern, floorPattern, ceilingPattern } from "../textures.js";

/**
 * Voxel gallery hall: textured floor, four walls and ceiling (pixel-art
 * textures on planes), plus the room lights. Receives shadows, casts none.
 */
export default function VoxelHall({ hall }) {
  const { width, depth, height } = hall;

  const textures = useMemo(
    () => ({
      wall: makeTexture(wallPattern()),
      floor: makeTexture(floorPattern()),
      ceiling: makeTexture(ceilingPattern()),
    }),
    []
  );

  const halfW = width / 2;
  const halfD = depth / 2;

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial map={textures.floor} texture-repeat={[15, 10]} roughness={0.8} />
      </mesh>

      {/* ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, height, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial map={textures.ceiling} texture-repeat={[15, 10]} roughness={0.9} />
      </mesh>

      {/* walls, normals facing inward */}
      <mesh position={[-halfW + 0.25, height / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[depth, height]} />
        <meshStandardMaterial map={textures.wall} texture-repeat={[10, 3]} roughness={0.9} />
      </mesh>
      <mesh position={[halfW - 0.25, height / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[depth, height]} />
        <meshStandardMaterial map={textures.wall} texture-repeat={[10, 3]} roughness={0.9} />
      </mesh>
      <mesh position={[0, height / 2, -halfD + 0.25]} receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={textures.wall} texture-repeat={[15, 3]} roughness={0.9} />
      </mesh>
      <mesh position={[0, height / 2, halfD - 0.25]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={textures.wall} texture-repeat={[15, 3]} roughness={0.9} />
      </mesh>

      {/* lights */}
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[10, 12, 6]}
        intensity={1.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0005}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={40}
      />
      <pointLight position={[-8, 5, -6]} intensity={24} distance={18} decay={2} color="#ffd9a8" />
      <pointLight position={[8, 5, 6]} intensity={24} distance={18} decay={2} color="#9d8cff" />
    </group>
  );
}
