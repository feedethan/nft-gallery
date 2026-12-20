import { useEffect, useMemo, useReducer, useState } from "react";
import { COLLECTION, NFTS } from "./data/nfts.js";
import { galleryReducer } from "./state.js";
import { computeLayout, computeColliders } from "./layout.js";
import Gallery from "./components/Gallery.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import EntryOverlay from "./components/ui/EntryOverlay.jsx";
import Crosshair from "./components/ui/Crosshair.jsx";
import Hud from "./components/ui/Hud.jsx";
import DetailPanel from "./components/ui/DetailPanel.jsx";

const HALL = { width: 30, depth: 20, height: 6 };

export default function App() {
  const [state, dispatch] = useReducer(galleryReducer, { locked: false, examiningId: null });
  const [inRangeId, setInRangeId] = useState(null);

  const layout = useMemo(() => computeLayout(NFTS, HALL), []);
  const colliders = useMemo(() => computeColliders(layout), [layout]);

  // pointer-lock state machine: locked → LOCK, unlocked (ESC/exit) → UNLOCK
  useEffect(() => {
    const onChange = () => dispatch({ type: document.pointerLockElement ? "LOCK" : "UNLOCK" });
    document.addEventListener("pointerlockchange", onChange);
    return () => document.removeEventListener("pointerlockchange", onChange);
  }, []);

  // ESC closes the detail modal while it is open
  useEffect(() => {
    if (state.examiningId == null) return;
    const onKey = (e) => {
      if (e.code === "Escape") dispatch({ type: "EXAMINE", id: null });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state.examiningId]);

  const handleEnter = () => {
    document.querySelector("canvas")?.requestPointerLock();
  };

  const handleExamine = (nft) => {
    dispatch({ type: "EXAMINE", id: nft ? nft.id : null });
  };

  const examiningNft =
    state.examiningId != null ? NFTS.find((n) => n.id === state.examiningId) ?? null : null;

  return (
    <div className="app">
      <div className="canvas-wrap">
        <ErrorBoundary>
          <Gallery
            layout={layout}
            colliders={colliders}
            locked={state.locked}
            inRangeId={inRangeId}
            onExamine={handleExamine}
            onInRange={setInRangeId}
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

      <div className="panel-layer">
        {examiningNft && (
          <DetailPanel nft={examiningNft} collection={COLLECTION} onClose={() => handleExamine(null)} />
        )}
      </div>
    </div>
  );
}
