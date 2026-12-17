import { useEffect, useState } from "react";
import { ArrowRight, BadgeCheck, CalendarDays, Check, Clock3, Eye, HousePlus, MapPin, Pencil, Settings2, Trash2, UserRound, X } from "lucide-react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import RoomCard from "../components/RoomCard";
import EmptyState from "../components/EmptyState";
import { formatDate, formatRent, imageFallback } from "../utils/format";

const tabs = ["Overview", "My bookings", "Room requests", "My listings", "Profile"];
const statusClass = { pending: "status-pending", accepted: "status-accepted", rejected: "status-rejected", cancelled: "status-cancelled", completed: "status-completed" };

export default function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState("Overview");
  const [bookings, setBookings] = useState([]);
  const [requests, setRequests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone || "" });
  const [password, setPassword] = useState({ currentPassword: "", password: "" });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [mine, owner, listingData, favouritesData] = await Promise.all([
        api.get("/bookings/mine"), api.get("/bookings/owner"), api.get("/rooms/mine"), api.get("/favourites")
      ]);
      setBookings(mine.data.bookings);
      setRequests(owner.data.bookings);
      setRooms(listingData.data.rooms);
      setFavourites(favouritesData.data.rooms);
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const cancel = async (bookingId) => {
    try { await api.post(`/bookings/${bookingId}/cancel`); showToast("Request cancelled."); await load(); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
  };
  const decide = async (bookingId, status) => {
    try { await api.patch(`/bookings/${bookingId}`, { status }); showToast(`Request ${status}.`); await load(); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
  };
  const updateProfile = async (event) => {
    event.preventDefault(); setBusy(true);
    try { const { data } = await api.patch("/auth/profile", profile); await refreshUser(); showToast("Your profile is updated."); setProfile({ name: data.user.name, phone: data.user.phone || "" }); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusy(false); }
  };
  const updatePassword = async (event) => {
    event.preventDefault(); setBusy(true);
    try { await api.patch("/auth/password", password); setPassword({ currentPassword: "", password: "" }); showToast("Password updated."); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusy(false); }
  };
  const uploadAvatar = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const body = new FormData();
      body.append("image", file);
      await api.post("/uploads/avatar", body, { headers: { "Content-Type": "multipart/form-data" } });
      await refreshUser();
      showToast("Profile photo updated.");
    } catch (error) { showToast(getErrorMessage(error), "error"); }
    finally { setBusy(false); event.target.value = ""; }
  };
  const resendVerification = async () => {
    try { await api.post("/auth/email/resend"); showToast("A new verification link was sent."); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
  };

  const bookingRow = (booking, owner = false) => <div className="booking-row" key={booking._id}>
    <Link className="booking-row-image" to={booking.room ? `/rooms/${booking.room._id}` : "/search"}><img src={booking.room?.images?.[0] || imageFallback} alt="" /></Link>
    <div className="booking-row-main"><span className={`status-pill ${statusClass[booking.status]}`}><i />{booking.status}</span><Link to={booking.room ? `/rooms/${booking.room._id}` : "/search"}><strong>{booking.room?.title || "Listing unavailable"}</strong></Link>
      <small><MapPin size={13} /> {booking.room?.location?.locality}, {booking.room?.location?.city}</small><small><CalendarDays size={13} /> Move in {formatDate(booking.moveInDate)}</small>
      {owner && booking.tenant && <small><UserRound size={13} /> {booking.tenant.name} · {booking.tenant.email}</small>}
    </div><div className="booking-row-side"><strong>{formatRent(booking.room?.rent)}</strong><small>{formatDate(booking.createdAt)}</small>
      {owner && booking.status === "pending" && <div className="request-actions"><button className="button button-primary button-small" onClick={() => decide(booking._id, "accepted")}><Check size={14} /> Accept</button><button className="button button-quiet button-small" onClick={() => decide(booking._id, "rejected")}><X size={14} /> Decline</button></div>}
      {!owner && ["pending", "accepted"].includes(booking.status) && <button type="button" className="text-link cancel-request" onClick={() => cancel(booking._id)}>Cancel request</button>}
    </div>
  </div>;

  return <main className="page-content dashboard-page"><div className="container"><div className="dashboard-welcome"><div><span className="eyebrow">YOUR LITTLE CORNER OF ROOMONRENT</span><h1>Hey, {user.name.split(" ")[0]}. <em>Good to see you.</em></h1><p>Find your next step, or keep an eye on how things are going.</p></div><Link to="/owner/new" className="button button-primary"><HousePlus size={17} /> List a room</Link></div>
    <div className="dashboard-layout"><aside className="dashboard-sidebar"><div className="dashboard-profile"><span className="dashboard-avatar">{user.avatar ? <img src={user.avatar} alt="" /> : user.name[0]}</span><div><strong>{user.name}</strong><small>{user.email}</small></div><BadgeCheck size={16} /></div><nav>{tabs.map((item) => <button className={tab === item ? "dashboard-tab-active" : ""} key={item} onClick={() => setTab(item)} type="button">
      {item === "Overview" ? <Eye size={17} /> : item === "My bookings" ? <CalendarDays size={17} /> : item === "Room requests" ? <Clock3 size={17} /> : item === "My listings" ? <MapPin size={17} /> : <Settings2 size={17} />}{item}{item === "Room requests" && requests.filter((request) => request.status === "pending").length > 0 && <span className="sidebar-count">{requests.filter((request) => request.status === "pending").length}</span>}
    </button>)}</nav><div className="dashboard-sidebar-note"><span>YOUR ROOMONRENT HOME</span><p>A good place to start. A great place to land.</p><span className="sidebar-note-star">✳</span></div></aside>
    <section className="dashboard-content"><div className="dashboard-content-head"><div><span className="eyebrow">{tab === "Overview" ? "A QUICK LOOK" : "YOUR SPACE"} · {tab.toUpperCase()}</span><h2>{tab === "Overview" ? "Your RoomOnRent story." : tab}</h2></div><span className="dashboard-date">{formatDate(new Date())}</span></div>
      {loading ? <div className="dashboard-loading"><span className="spinner-border" role="status" /> Loading your dashboard…</div> :
        tab === "Overview" ? <>
          <div className="dashboard-stat-grid"><div className="dashboard-stat"><span className="dashboard-stat-icon lavender"><CalendarDays size={18} /></span><span>My bookings</span><strong>{bookings.length}</strong><small>All your room requests</small></div><div className="dashboard-stat"><span className="dashboard-stat-icon peach"><Clock3 size={18} /></span><span>Waiting for you</span><strong>{requests.filter((request) => request.status === "pending").length}</strong><small>Requests to review</small></div><div className="dashboard-stat"><span className="dashboard-stat-icon mint"><MapPin size={18} /></span><span>Your listings</span><strong>{rooms.length}</strong><small>Places you've shared</small></div></div>
          <div className="dashboard-section-head"><div><h3>Recent room requests</h3><p>Requests you recently sent to an owner.</p></div><button className="text-link" onClick={() => setTab("My bookings")}>View all <ArrowRight size={15} /></button></div>
          {bookings.length ? <div className="booking-list">{bookings.slice(0, 3).map((booking) => bookingRow(booking))}</div> : <EmptyState title="Nothing booked just yet" description="The room you love is out there. Let's find it." />}
          <div className="dashboard-section-head"><div><h3>Rooms you saved</h3><p>A little list of places you liked.</p></div><Link className="text-link" to="/favourites">View all <ArrowRight size={15} /></Link></div>
          {favourites.length ? <div className="room-grid dashboard-favourites">{favourites.slice(0, 2).map((room) => <RoomCard key={room._id} room={room} />)}</div> : <p className="muted-copy">Tap the heart on a room to save it here.</p>}
        </> : tab === "My bookings" ? bookings.length ? <div className="booking-list">{bookings.map((booking) => bookingRow(booking))}</div> : <EmptyState title="No room requests yet" description="Once you find a room you love, your requests will show up here." /> :
        tab === "Room requests" ? requests.length ? <div className="booking-list">{requests.map((booking) => bookingRow(booking, true))}</div> : <EmptyState title="Your room requests will live here" description="When a renter is interested, you'll see their request right here." actionLabel="List your first room" /> :
        tab === "My listings" ? rooms.length ? <div className="owner-listing-grid">{rooms.map((room) => <div className="owner-listing-card" key={room._id}><Link to={`/rooms/${room._id}`}><img src={room.images?.[0] || imageFallback} alt="" /><span className={`status-pill ${room.status === "active" || room.status === "rented" ? "status-accepted" : "status-pending"}`}><i />{room.status}</span></Link><div><strong>{room.title}</strong><small>{formatRent(room.rent)} / month · {room.location?.locality}</small><div className="owner-listing-actions"><Link className="text-link" to={`/owner/edit/${room._id}`}><Pencil size={13} /> Edit</Link>{room.status !== "rented" && <button className="text-link" onClick={async () => { try { await api.patch(`/rooms/${room._id}`, { status: room.status === "active" ? "paused" : "active" }); showToast("Listing updated."); await load(); } catch (error) { showToast(getErrorMessage(error), "error"); } }}>{room.status === "active" ? "Pause listing" : "Activate listing"}</button>}<button className="text-link danger-link" onClick={async () => { if (!window.confirm("Remove this room listing?")) return; try { await api.delete(`/rooms/${room._id}`); showToast("Listing removed."); await load(); } catch (error) { showToast(getErrorMessage(error), "error"); } }}><Trash2 size={13} /> Remove</button></div></div></div>)}</div> : <EmptyState title="Share a room with someone" description="Your listing can help someone find their next home." action={() => window.location.assign("/owner/new")} actionLabel="Create a listing" /> :
        <div className="profile-settings"><div><h3>Your details</h3><p>Keep your contact details up to date.</p><div className="profile-photo-picker">{user.avatar ? <img src={user.avatar} alt="Your profile" /> : <span>{user.name[0]}</span>}<label className="button button-secondary">{busy ? "Uploading…" : "Change photo"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={uploadAvatar} /></label></div></div><form className="settings-form" onSubmit={updateProfile}><label className="form-field"><span>Your name</span><input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} required minLength="2" /></label><label className="form-field"><span>Email address</span><input value={user.email} disabled /><small>{user.emailVerified ? "Verified" : <>Not verified yet. <button className="inline-button" type="button" onClick={resendVerification}>Resend verification link</button></>}</small></label><label className="form-field"><span>Phone number</span><input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="+919876543210" /></label><button className="button button-primary" disabled={busy}>Save profile</button></form>
          <div className="settings-divider" /><div><h3>Change password</h3><p>Use a different password for your account.</p></div><form className="settings-form" onSubmit={updatePassword}><label className="form-field"><span>Current password</span><input type="password" value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} required /></label><label className="form-field"><span>New password</span><input type="password" value={password.password} onChange={(event) => setPassword({ ...password, password: event.target.value })} required minLength="10" /></label><button className="button button-secondary" disabled={busy}>Change password</button></form>
        </div>}
    </section></div></div></main>;
}
