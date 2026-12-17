export default function LoadingCards({ count = 3 }) {
  return <div className="room-grid">{Array.from({ length: count }, (_, index) => <div className="room-card skeleton-card" key={index}><div className="skeleton skeleton-image" /><div className="skeleton-copy"><div className="skeleton skeleton-line short" /><div className="skeleton skeleton-line" /><div className="skeleton skeleton-line medium" /></div></div>)}</div>;
}
