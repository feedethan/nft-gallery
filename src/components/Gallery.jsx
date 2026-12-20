import { Suspense, useCallback, useMemo, useRef, useState } from "react";
import { Canvas, useLoader } from "@react-three/fiber";
import { Loader } from "@react-three/drei";
import { TextureLoader } from "three";
import { NFTS, COLLECTION } from "../data/nfts.js";
import VoxelHall from "./VoxelHall.jsx";
import Painting from "./Painting.jsx";
import PlayerController from "./PlayerController.jsx";
import PlayerArms from "./PlayerArms.jsx";
import ExamineSystem from "./ExamineSystem.jsx";
import DetailPanel from "./ui/DetailPanel.jsx";

const HALL = { width: 30, depth: 20, height: 6 };

/**
 * The 3D gallery: hall, 50 paintings, first-person controller, arms, the
 * examine system and the detail panel. Textures are preloaded as one batch
 * so the Loader can show real progress; Paintings then hit the loader cache.
 * DetailPanel (drei Html) renders inside the Canvas and portals into the DOM
 * layer owned by App.
 */
export default function Gallery({ layout, colliders, locked, inRangeId, examiningNft, panelPosition, panelLayer, onExamine, onInRange, onClose }) {
  const meshById = useRef(new Map());
  const [arm, setArm] = useState({ moving: false, speed: 0 });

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
      camera={{ position: [0, 1.6, 6], fov: 70, near: 0.1, far: 100 }}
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

      <PlayerController enabled={locked} colliders={colliders} onMove={setArm} />
      <PlayerArms moving={arm.moving} speed={arm.speed} />
      <ExamineSystem layout={layout} meshById={meshById} locked={locked} onExamine={onExamine} onInRange={onInRange} />
      {examiningNft && panelPosition && (
        <DetailPanel
          nft={examiningNft}
          collection={COLLECTION}
          position={panelPosition}
          onClose={onClose}
          portal={panelLayer}
        />
      )}
    </Canvas>
  );
}
