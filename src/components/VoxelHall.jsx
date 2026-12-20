import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  makeTexture,
  grassTopPattern,
  dirtPattern,
  cobblePattern,
  stonePattern,
} from "../textures.js";

/**
 * A true voxel room built from 1-unit cubes (Minecraft style): a grass-block
 * floor, cobblestone walls and a stone ceiling. Geometries are merged per
 * surface (single material each), so the whole room costs a handful of draw
 * calls. The floor is two meshes: a dirt body and a thin grass top slab.
 */
export default function VoxelHall({ hall }) {
  const { width, depth, height } = hall;

  const textures = useMemo(
    () => ({
      grass: makeTexture(grassTopPattern()),
      dirt: makeTexture(dirtPattern()),
      cobble: makeTexture(cobblePattern()),
      stone: makeTexture(stonePattern()),
    }),
    []
  );

  const geometries = useMemo(() => {
    const halfW = width / 2;
    const halfD = depth / 2;
    const box = () => new THREE.BoxGeometry(1, 1, 1);
    const grassSlab = () => new THREE.BoxGeometry(1, 0.06, 1);

    // floor: dirt bodies + grass top slabs over the interior (28 x 18)
    const dirt = [];
    const grass = [];
    for (let gx = 0; gx < width - 2; gx++) {
      for (let gz = 0; gz < depth - 2; gz++) {
        const x = -halfW + 1 + gx + 0.5;
        const z = -halfD + 1 + gz + 0.5;
        const d = box();
        d.translate(x, 0.5, z);
        dirt.push(d);
        const g = grassSlab();
        g.translate(x, 0.97, z); // grass surface sits exactly at y = 1.0
        grass.push(g);
      }
    }

    // walls: cobblestone, 1-unit thick; corner columns belong to the x-walls
    const walls = [];
    const wallBlock = (x, y, z) => {
      const g = box();
      g.translate(x, y, z);
      walls.push(g);
    };
    for (const sx of [-1, 1]) {
      for (let gz = 0; gz < depth; gz++) {
        for (let gy = 0; gy < height; gy++) {
          wallBlock(sx * (halfW - 0.5), gy + 0.5, -halfD + gz + 0.5);
        }
      }
    }
    for (const sz of [-1, 1]) {
      for (let gx = 1; gx < width - 1; gx++) {
        for (let gy = 0; gy < height; gy++) {
          wallBlock(-halfW + gx + 0.5, gy + 0.5, sz * (halfD - 0.5));
        }
      }
    }

    // ceiling: stone blocks over the interior
    const ceiling = [];
    for (let gx = 0; gx < width - 2; gx++) {
      for (let gz = 0; gz < depth - 2; gz++) {
        const g = box();
        g.translate(-halfW + 1 + gx + 0.5, height - 0.5, -halfD + 1 + gz + 0.5);
        ceiling.push(g);
      }
    }

    return {
      dirt: mergeGeometries(dirt),
      grass: mergeGeometries(grass),
      walls: mergeGeometries(walls),
      ceiling: mergeGeometries(ceiling),
    };
  }, [width, depth, height]);

  const dirtMat = useMemo(() => new THREE.MeshStandardMaterial({ map: textures.dirt, roughness: 0.95 }), [textures]);
  const grassMat = useMemo(() => new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.95 }), [textures]);
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ map: textures.cobble, roughness: 0.95 }), [textures]);
  const ceilingMat = useMemo(() => new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.95 }), [textures]);

  return (
    <group>
      <mesh geometry={geometries.dirt} material={dirtMat} receiveShadow />
      <mesh geometry={geometries.grass} material={grassMat} receiveShadow />
      <mesh geometry={geometries.walls} material={wallMat} castShadow receiveShadow />
      <mesh geometry={geometries.ceiling} material={ceilingMat} castShadow receiveShadow />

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
