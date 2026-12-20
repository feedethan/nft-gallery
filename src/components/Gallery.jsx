import { Suspense, useCallback, useMemo, useRef } from "react";
import { Canvas, useLoader } from "@react-three/fiber";
import { Loader } from "@react-three/drei";
import { TextureLoader } from "three";
import { NFTS } from "../data/nfts.js";
import VoxelHall from "./VoxelHall.jsx";
import Painting from "./Painting.jsx";
import PlayerController from "./PlayerController.jsx";
import PlayerModel from "./PlayerModel.jsx";
import ExamineSystem from "./ExamineSystem.jsx";

const HALL = { width: 30, depth: 20, height: 8 };

/**
 * The 3D gallery: hall, 50 paintings, the third-person player (controller +
 * character model) and the examine system. Textures are preloaded as one
 * batch so the Loader can show real progress; Paintings then hit the loader
 * cache. The detail modal is a plain DOM overlay rendered by App.
 */
export default function Gallery({ layout, colliders, locked, inRangeId, onExamine, onInRange }) {
  const meshById = useRef(new Map());
  const player = useRef({ pos: [0, 0, 6], yaw: 0, pitch: 0.5, moving: false, speed: 0 });

  const registerMesh = useCallback((id, mesh) => {
    if (mesh) meshById.current.set(id, mesh);
    else meshById.current.delete(id);
  }, []);

  // batch-preload all NFT textures (drives the Loader progress bar)
  const urls = useMemo(() => NFTS.map((n) => n.image), []);
  useLoader(TextureLoader, urls);

  const paintings = useMemo(
    () => layout.walls.flatMap((w) => w.paintings),
    [layout]
  );

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ position: [0, 2.5, 10.5], fov: 70, near: 0.1, far: 100 }}
      gl={{ powerPreference: "high-performance" }}
    >
      <color attach="background" args={["#1a1d24"]} />

      <Suspense fallback={null}>
        <Loader />
        <VoxelHall hall={HALL} />
        {paintings.map((p) => (
          <Painting
            key={p.nft.id}
            placement={p}
            highlight={inRangeId === p.nft.id}
            registerMesh={registerMesh}
          />
        ))}
      </Suspense>

      <PlayerController enabled={locked} colliders={colliders} player={player} />
      <PlayerModel player={player} />
      <ExamineSystem layout={layout} meshById={meshById} player={player} locked={locked} onExamine={onExamine} onInRange={onInRange} />
    </Canvas>
  );
}
