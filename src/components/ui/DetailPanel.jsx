/**
 * Detail modal: a fixed-position DOM overlay (not 3D-anchored), so it never
 * scales with camera distance. Closes via the × button, the backdrop, or
 * ESC (ESC handler lives in App).
 */
export default function DetailPanel({ nft, collection, onClose }) {
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal" role="dialog" aria-label={nft.name}>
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
    </>
  );
}
