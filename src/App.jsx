import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { COLLECTION, NFTS } from "./data/nfts.js";
import { galleryReducer } from "./state.js";
import { computeLayout, computeColliders } from "./layout.js";
import Gallery from "./components/Gallery.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import EntryOverlay from "./components/ui/EntryOverlay.jsx";
import Crosshair from "./components/ui/Crosshair.jsx";
import Hud from "./components/ui/Hud.jsx";

const HALL = { width: 30, depth: 20, height: 6 };

export default function App() {
  const [state, dispatch] = useReducer(galleryReducer, { locked: false, examiningId: null });
  const [inRangeId, setInRangeId] = useState(null);
  const panelLayer = useRef(null);

  const layout = useMemo(() => computeLayout(NFTS, HALL), []);
  const colliders = useMemo(() => computeColliders(layout), [layout]);

  // pointer-lock state machine: locked → LOCK, unlocked (ESC/exit) → UNLOCK
  useEffect(() => {
    const onChange = () => dispatch({ type: document.pointerLockElement ? "LOCK" : "UNLOCK" });
    document.addEventListener("pointerlockchange", onChange);
    return () => document.removeEventListener("pointerlockchange", onChange);
  }, []);

  const handleEnter = () => {
    document.querySelector("canvas")?.requestPointerLock();
  };

  const handleExamine = (nft) => {
    dispatch({ type: "EXAMINE", id: nft ? nft.id : null });
  };

  const examiningNft =
    state.examiningId != null ? NFTS.find((n) => n.id === state.examiningId) ?? null : null;

  // panel anchor: the examining painting's world position from the layout
  const panelPosition = useMemo(() => {
    if (state.examiningId == null) return null;
    for (const wall of layout.walls) {
      for (const p of wall.paintings) {
        if (p.nft.id === state.examiningId) return p.position;
      }
    }
    return null;
  }, [state.examiningId, layout]);

  return (
    <div className="app">
      <div className="canvas-wrap">
        <ErrorBoundary>
          <Gallery
            layout={layout}
            colliders={colliders}
            locked={state.locked}
            inRangeId={inRangeId}
            examiningNft={examiningNft}
            panelPosition={panelPosition}
            panelLayer={panelLayer}
            onExamine={handleExamine}
            onInRange={setInRangeId}
            onClose={() => handleExamine(null)}
          />
        </ErrorBoundary>
      </div>

      {state.locked && (
        <>
          <Crosshair />
          <Hud collection={COLLECTION} inRange={inRangeId} examining={state.examiningId} />
        </>
      )}

      {!state.locked && (
        <EntryOverlay collection={COLLECTION} count={NFTS.length} onEnter={handleEnter} />
      )}

      <div className="panel-layer" ref={panelLayer} />
    </div>
  );
}
