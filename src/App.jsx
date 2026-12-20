import { Suspense, useRef, useState } from "react";
import { useProgress } from "@react-three/drei";
import { COLLECTION, NFTS } from "./data/nfts.js";
import Gallery from "./components/Gallery.jsx";
import DetailPanel from "./components/DetailPanel.jsx";

function LoadingHud() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return <div className="loading">載入中 · {progress.toFixed(0)}%</div>;
}

export default function App() {
  const [selected, setSelected] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const panelLayer = useRef(null);

  // anchor the detail panel just in front of the selected frame
  const panelPosition = selected
    ? (() => {
        const i = NFTS.findIndex((n) => n.id === selected.id);
        const total = NFTS.length;
        const theta = ((i % (total / 2)) / (total / 2)) * Math.PI * 2;
        const radius = 9;
        const y = i >= total / 2 ? 1.35 : 3.05;
        const x = Math.sin(theta) * radius;
        const z = Math.cos(theta) * radius;
        // push toward the gallery center so the panel floats clear of the frame
        return [x * 0.86, y + 0.45, z * 0.86];
      })()
    : [0, 0, 0];

  return (
    <div className="app">
      <div className="canvas-wrap">
        <Gallery onSelect={setSelected} autoRotate={autoRotate} />
      </div>

      <div className="hud">
        <div className="header">
          <h1>
            Hooja <span className="badge">3D Gallery</span>
          </h1>
          <p>共 {NFTS.length} 件作品 · 總供應量 {COLLECTION.totalSupply.toLocaleString()}</p>
        </div>

        <div className="controls">
          <button
            className={`btn ${autoRotate ? "active" : ""}`}
            onClick={() => setAutoRotate((v) => !v)}
          >
            {autoRotate ? "停止旋轉" : "自動旋轉"}
          </button>
        </div>

        <div className="footer">
          <span>🖱️ 拖拽旋轉</span>
          <span>🔍 滾輪縮放</span>
          <span>👆 點擊作品查看詳情</span>
        </div>

        <LoadingHud />
      </div>

      <div className="panel-layer" ref={panelLayer}>
        {selected && (
          <DetailPanel
            nft={selected}
            collection={COLLECTION}
            position={panelPosition}
            onClose={() => setSelected(null)}
            portal={panelLayer}
          />
        )}
      </div>
    </div>
  );
}
