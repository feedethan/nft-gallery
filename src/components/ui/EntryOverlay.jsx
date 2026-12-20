/**
 * Entry overlay: shown when not pointer-locked. The button requests pointer
 * lock (the required user gesture). Reappears after ESC unlocks.
 */
export default function EntryOverlay({ collection, count, onEnter }) {
  return (
    <div className="entry-overlay">
      <div className="entry-card">
        <div className="entry-badge">Voxel Gallery</div>
        <h1>{collection.name} · 体素美术馆</h1>
        <p className="entry-sub">
          {count} 件作品 · 总供应量 {collection.totalSupply.toLocaleString()}
        </p>
        <p className="entry-desc">{collection.description}</p>
        <button className="entry-btn" onClick={onEnter}>
          进入展厅
        </button>
        <p className="entry-hint">WASD 移动 · 鼠标转视角 · 走近作品按 E 检视 · ESC 退出</p>
      </div>
    </div>
  );
}
