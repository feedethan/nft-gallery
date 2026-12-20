import { Html } from "@react-three/drei";

/**
 * Click-to-open detail panel. Anchored to the 3D position of the selected
 * frame (offset toward the gallery center) and portaled into a fixed DOM
 * layer over the canvas, per the drei Html portal pattern.
 */
export default function DetailPanel({ nft, collection, position, onClose, portal }) {
  return (
    <Html portal={portal} position={position} center distanceFactor={12}>
      <div className="detail">
        <button className="close" onClick={onClose} aria-label="關閉">
          ×
        </button>
        <img src={nft.image} alt={nft.name} />
        <h3>{nft.name}</h3>
        <div className="meta">Token ID · {nft.id} · {collection.name}</div>
        <div className="desc">{collection.description}</div>
        <div className="source">
          資料來源：<a href={collection.sourceUrl} target="_blank" rel="noreferrer">{collection.sourceUrl}</a>
        </div>
      </div>
    </Html>
  );
}
