import { Suspense, useEffect, useMemo, useRef } from "react";
import { useTexture } from "@react-three/drei";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as THREE from "three";
import { framePattern, makeTexture } from "../textures.js";

/**
 * One NFT in a voxel frame. The frame is 8 boxes merged into one geometry;
 * the artwork is a basic-material plane (toneMapped off, sRGB via useTexture).
 * Highlight is driven by the `highlight` prop via the frame material's emissive.
 *
 * Props: placement { nft, position, rotationY }, highlight, registerMesh(id, mesh|null)
 */
export default function Painting({ placement, highlight, registerMesh }) {
  const { nft, position, rotationY } = placement;
  const frameRef = useRef();

  const frameGeometry = useMemo(() => {
    const boxes = [];
    const OUTER = 1.9, INNER = 1.6, T = 0.12, BORDER = (OUTER - INNER) / 2;
    const add = (x, y, w, h) => {
      const g = new THREE.BoxGeometry(w, h, T);
      g.translate(x, y, 0);
      boxes.push(g);
    };
    add(0, OUTER / 2 - BORDER / 2, OUTER, BORDER); // top
    add(0, -OUTER / 2 + BORDER / 2, OUTER, BORDER); // bottom
    add(-OUTER / 2 + BORDER / 2, 0, BORDER, INNER); // left
    add(OUTER / 2 - BORDER / 2, 0, BORDER, INNER); // right
    add(-OUTER / 2 + BORDER / 2, OUTER / 2 - BORDER / 2, BORDER, BORDER); // corners
    add(OUTER / 2 - BORDER / 2, OUTER / 2 - BORDER / 2, BORDER, BORDER);
    add(-OUTER / 2 + BORDER / 2, -OUTER / 2 + BORDER / 2, BORDER, BORDER);
    add(OUTER / 2 - BORDER / 2, -OUTER / 2 + BORDER / 2, BORDER, BORDER);
    return mergeGeometries(boxes, false);
  }, []);

  const frameTexture = useMemo(() => makeTexture(framePattern()), []);

  useEffect(() => {
    registerMesh(nft.id, frameRef.current);
    return () => registerMesh(nft.id, null);
  }, [nft.id, registerMesh]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh ref={frameRef} geometry={frameGeometry} castShadow={false}>
        <meshStandardMaterial
          map={frameTexture}
          emissive={highlight ? "#d4a64a" : "#000000"}
          emissiveIntensity={highlight ? 0.6 : 0}
          roughness={0.6}
          metalness={0.1}
        />
      </mesh>
      <Suspense fallback={null}>
        <Artwork image={nft.image} />
      </Suspense>
    </group>
  );
}

function Artwork({ image }) {
  const [tex] = useTexture([image]);
  return (
    <mesh position={[0, 0, 0.061]}>
      <planeGeometry args={[1.6, 1.6]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}
