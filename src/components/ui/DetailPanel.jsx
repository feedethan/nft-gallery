import { Html } from "@react-three/drei";

/**
 * Detail panel anchored to a painting's world position, portaled into a fixed
 * DOM layer above the canvas (drei Html portal pattern).
 */
export default function DetailPanel({ nft, collection, position, onClose, portal }) {
  return (
    <Html portal={portal} position={position} center distanceFactor={12}>
      <div className="detail">
        <button className="close" onClick={onClose} aria-label="关闭">
          ×
        </button>
        <img src={nft.image} alt={nft.name} />
        <h3>{nft.name}</h3>
        <div className="meta">Token ID · {nft.id}</div>
        <div className="desc">{collection.description}</div>
        <div className="source">
          资料来源：<a href={collection.sourceUrl} target="_blank" rel="noreferrer">{collection.sourceUrl}</a>
        </div>
      </div>
    </Html>
  );
}
