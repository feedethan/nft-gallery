/** In-scene HUD: collection name + examine hints, shown while locked. */
export default function Hud({ collection, inRange, examining }) {
  return (
    <div className="hud">
      <div className="header">
        <h1>
          {collection.name} <span className="badge">Voxel Gallery</span>
        </h1>
        <p>共 {collection.totalSupply.toLocaleString()} 件供应 · 拖动鼠标环视</p>
      </div>
      <div className="hint">
        {examining ? "再按 E 关闭" : inRange != null ? "按 E 检视" : null}
      </div>
    </div>
  );
}
