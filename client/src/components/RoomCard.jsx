import React from "react";
import { ArrowUpRight, Heart, MapPin, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { formatRent, imageFallback } from "../utils/format";

export default function RoomCard({ room, onFavourite, isFavourite = false, badge }) {
  return (
    <article className="room-card">
      <Link to={`/rooms/${room._id}`} className="room-card-image" aria-label={`View ${room.title}`}>
        <img src={room.images?.[0] || imageFallback} alt={room.title} loading="lazy" />
        {badge && <span className="image-badge"><Sparkles size={13} /> {badge}</span>}
        {onFavourite && (
          <button type="button" className={`icon-button favourite-button ${isFavourite ? "is-favourite" : ""}`}
            aria-label={isFavourite ? "Remove from favourites" : "Save to favourites"}
            onClick={(event) => { event.preventDefault(); event.stopPropagation(); onFavourite(room._id); }}>
            <Heart size={18} fill={isFavourite ? "currentColor" : "none"} />
          </button>
        )}
      </Link>
      <div className="room-card-content">
        <div className="room-card-heading">
          <div>
            <span className="eyebrow">{room.roomType}</span>
            <h3><Link to={`/rooms/${room._id}`}>{room.title}</Link></h3>
          </div>
          <Link className="card-arrow" to={`/rooms/${room._id}`} aria-label={`View ${room.title}`}><ArrowUpRight size={17} /></Link>
        </div>
        <p className="room-location"><MapPin size={15} /> {room.location?.locality}, {room.location?.city}</p>
        <div className="room-card-bottom">
          <div><strong>{formatRent(room.rent)}</strong><span> / month</span></div>
          {room.furnishing && <span className="furnishing-pill">{room.furnishing}</span>}
        </div>
      </div>
    </article>
  );
}
