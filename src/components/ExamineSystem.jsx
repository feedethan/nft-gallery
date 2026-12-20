import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { frameExamineUpdate, keyExamineUpdate } from "../examineLogic.js";

const EXAMINE_RANGE = 3.5;

/**
 * Examine system: raycasts down the camera's forward axis every frame.
 * A painting within EXAMINE_RANGE is reported via onInRange (drives the
 * frame highlight + HUD hint); pressing E toggles the detail panel via
 * onExamine(nft | null, worldPosition). Looking away — or turning to a
 * different painting — auto-closes. Transitions live in examineLogic.js.
 *
 * Props: layout, meshById (Map<id, THREE.Mesh> owned by Gallery), locked,
 *        onExamine(nft|null, position), onInRange(id|null)
 */
export default function ExamineSystem({ layout, meshById, locked, onExamine, onInRange }) {
  const camera = useThree((s) => s.camera);
  const raycaster = useThree((s) => s.raycaster);
  const inRangeId = useRef(null);
  const examiningId = useRef(null);
  const ray = useMemo(() => new THREE.Vector2(0, 0), []);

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
    raycaster.setFromCamera(ray, camera);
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
