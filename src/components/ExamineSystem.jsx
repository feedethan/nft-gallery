import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { frameExamineUpdate, keyExamineUpdate } from "../examineLogic.js";
import { FLOOR_TOP } from "../layout.js";

const EXAMINE_RANGE = 3.5;

/**
 * Examine system: raycasts from the character's eye along the camera's
 * forward direction every frame. A painting within EXAMINE_RANGE is reported
 * via onInRange (drives the frame highlight + HUD hint); pressing E toggles
 * the detail panel via onExamine(nft | null, worldPosition). Looking away —
 * or turning to a different painting — auto-closes. Transitions live in
 * examineLogic.js.
 *
 * Props: layout, meshById (Map<id, THREE.Mesh> owned by Gallery), player,
 *        locked, onExamine(nft|null, position), onInRange(id|null)
 */
export default function ExamineSystem({ layout, meshById, player, locked, onExamine, onInRange }) {
  const camera = useThree((s) => s.camera);
  const raycaster = useThree((s) => s.raycaster);
  const inRangeId = useRef(null);
  const examiningId = useRef(null);
  const rayDir = useMemo(() => new THREE.Vector3(0, 0, -1), []);

  const findPainting = useCallback(
    (id) => {
      for (const wall of layout.walls) {
        for (const p of wall.paintings) {
          if (p.nft.id === id) return p;
        }
      }
      return null;
    },
    [layout]
  );

  // ESC / re-entry: drop any examination held from the previous session
  useEffect(() => {
    examiningId.current = null;
  }, [locked]);

  useFrame(() => {
    const p = player.current;
    // camera forward, projected onto the horizontal plane: the examine ray
    // follows what is in front of the character, not the downward camera tilt
    rayDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
    rayDir.y = 0;
    if (rayDir.lengthSq() < 1e-6) return;
    rayDir.normalize();
    raycaster.set(new THREE.Vector3(p.pos[0], 1.5 + FLOOR_TOP, p.pos[2]), rayDir);
    const hits = raycaster.intersectObjects([...meshById.current.values()], false);
    const hit = hits.length > 0 && hits[0].distance < EXAMINE_RANGE ? hits[0].object : null;
    const hitId = hit
      ? [...meshById.current.entries()].find(([, m]) => m === hit)?.[0] ?? null
      : null;

    const nextExamining = frameExamineUpdate({ hitId, examiningId: examiningId.current });
    if (nextExamining !== examiningId.current) {
      examiningId.current = nextExamining;
      if (nextExamining === null) onExamine(null, null);
    }
    if (hitId !== inRangeId.current) {
      inRangeId.current = hitId;
      onInRange(hitId);
    }
  });

  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== "KeyE" || inRangeId.current === null) return;
      const next = keyExamineUpdate({ hitId: inRangeId.current, examiningId: examiningId.current });
      if (next === examiningId.current) return;
      examiningId.current = next;
      if (next === null) {
        onExamine(null, null);
      } else {
        const painting = findPainting(next);
        if (painting) onExamine(painting.nft, painting.position);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [findPainting, onExamine]);

  return null;
}
