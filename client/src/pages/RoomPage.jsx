import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Bath, BedDouble, CalendarDays, Check, Heart, MapPin, MessageCircle, ShieldCheck, Sofa } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import RoomCard from "../components/RoomCard";
import EmptyState from "../components/EmptyState";
import LoadingCards from "../components/LoadingCards";
import { formatDate, formatRent, imageFallback } from "../utils/format";

export default function RoomPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [room, setRoom] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [moveInDate, setMoveInDate] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    setLoading(true);
    api.get(`/rooms/${id}`).then(({ data }) => { setRoom(data.room); setSimilar(data.similar); })
      .catch((error) => showToast(getErrorMessage(error), "error")).finally(() => setLoading(false));
  }, [id, showToast]);

  const requestRoom = async () => {
    if (!user) return navigate("/login", { state: { from: { pathname: `/rooms/${id}` } } });
    if (!moveInDate) return showToast("Choose a move-in date first.", "error");
    setBusy(true);
    try {
      await api.post(`/rooms/${id}/bookings`, { moveInDate, message });
      showToast("Request sent! The owner will get back to you.");
      setMessage("");
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusy(false); }
  };
  const toggleFavourite = async () => {
    if (!user) return navigate("/login");
    try { const { data } = await api.post(`/rooms/${id}/favourite`); showToast(data.favourite ? "Saved to your favourites." : "Removed from favourites."); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
  };

  if (loading) return <main className="page-content"><div className="container"><div className="skeleton skeleton-detail" /><LoadingCards /></div></main>;
  if (!room) return <main className="page-content"><div className="container"><EmptyState title="We couldn't find that room" description="It may have been removed or already rented." /></div></main>;
  const gallery = room.images?.length ? room.images : [imageFallback];

  return <main className="page-content room-detail-page"><div className="container">
    <Link to="/search" className="back-link"><ArrowLeft size={16} /> Back to rooms</Link>
    <div className="detail-topline"><div><span className="eyebrow">{room.roomType} · {room.furnishing}</span><h1>{room.title}</h1><p><MapPin size={16} /> {room.location.locality}, {room.location.city}</p></div><button className="button button-secondary" onClick={toggleFavourite}><Heart size={17} /> Save room</button></div>
    <div className="room-gallery"><div className="gallery-main"><img src={gallery[activeImage]} alt={`${room.title}, photo ${activeImage + 1}`} /></div><div className="gallery-thumbs">{gallery.slice(0, 4).map((image, index) => <button key={image} type="button" className={activeImage === index ? "gallery-thumb-active" : ""} onClick={() => setActiveImage(index)}><img src={image} alt={`Room photo ${index + 1}`} loading="lazy" /></button>)}{gallery.length > 4 && <button className="gallery-more" type="button" onClick={() => setActiveImage((activeImage + 1) % gallery.length)}>+{gallery.length - 4}<span>photos</span></button>}</div></div>
    <div className="detail-layout"><div className="detail-main">
      <div className="detail-owner-row"><div className="owner-avatar">{room.owner?.avatar ? <img src={room.owner.avatar} alt="" /> : room.owner?.name?.[0]}</div><div><strong>Hosted by {room.owner?.name}</strong><small>Member since {formatDate(room.owner?.createdAt || room.createdAt)}</small></div><span className="verified-chip"><ShieldCheck size={14} /> Listed by owner</span></div>
      <div className="detail-facts"><span><BedDouble size={19} /><strong>{room.bedrooms} bedroom{room.bedrooms > 1 ? "s" : ""}</strong></span><span><Bath size={19} /><strong>{room.bathrooms} bathroom{room.bathrooms > 1 ? "s" : ""}</strong></span><span><Sofa size={19} /><strong>{room.furnishing}</strong></span><span><CalendarDays size={19} /><strong>Available {formatDate(room.availableFrom)}</strong></span></div>
      <section className="detail-section"><span className="eyebrow">A LITTLE ABOUT THE PLACE</span><h2>Make yourself at home.</h2><p className="description-copy">{room.description}</p></section>
      <section className="detail-section"><span className="eyebrow">THE GOOD STUFF</span><h2>Thoughtful little extras.</h2><div className="amenity-grid">{(room.amenities?.length ? room.amenities : ["No amenities listed yet"]).map((amenity) => <span key={amenity}><Check size={16} /> {amenity}</span>)}</div></section>
      <section className="detail-section"><span className="eyebrow">THE NEIGHBOURHOOD</span><h2>Right where you want to be.</h2><p><MapPin size={17} /> {room.location.address || "Exact address shared after your request is accepted"}{room.location.landmark ? ` · Near ${room.location.landmark}` : ""}, {room.location.locality}, {room.location.city}</p>
        {room.location.coordinates?.coordinates?.length === 2 && <a className="text-link" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${room.location.coordinates.coordinates[1]},${room.location.coordinates.coordinates[0]}`}>Open map <ArrowRight size={16} /></a>}
      </section>
    </div><aside className="booking-card"><div className="booking-price"><strong>{formatRent(room.rent)}</strong><span> / month</span></div><div className="booking-summary">{room.deposit > 0 && <div><span>Security deposit</span><strong>{formatRent(room.deposit)}</strong></div>}<div><span>Brokerage</span><strong className="no-brokerage">₹0, always</strong></div></div>
      <label className="filter-label">When are you moving in?<input type="date" min={new Date(room.availableFrom).toISOString().slice(0, 10)} value={moveInDate} onChange={(event) => setMoveInDate(event.target.value)} /></label>
      <label className="filter-label">A note for the owner<textarea rows="3" maxLength="1000" placeholder="A little about you, and what you're looking for…" value={message} onChange={(event) => setMessage(event.target.value)} /></label>
      <button type="button" className="button button-primary booking-submit" onClick={requestRoom} disabled={busy || room.status === "rented" || String(room.owner?._id) === String(user?.id)}>{busy ? "Sending request…" : String(room.owner?._id) === String(user?.id) ? "Your listing" : room.status === "rented" ? "No longer available" : "Request this room"} <ArrowRight size={17} /></button>
      <p className="booking-reassurance"><ShieldCheck size={15} /> No payment now. The owner will respond to your request.</p><div className="booking-contact"><MessageCircle size={16} /> No brokerage, no awkward middlemen.</div>
    </aside></div>
    <section className="similar-section"><div className="section-heading"><div><span className="eyebrow">A FEW MORE LIKE THIS</span><h2>Good rooms <em>nearby.</em></h2></div><Link to={`/search?city=${encodeURIComponent(room.location.city)}`} className="text-link">See all in {room.location.city} <ArrowRight size={16} /></Link></div>
      {similar.length ? <div className="room-grid">{similar.map((item) => <RoomCard key={item._id} room={item} />)}</div> : <p className="muted-copy">New rooms in this neighbourhood are added often. Check back soon.</p>}
    </section>
  </div></main>;
}
