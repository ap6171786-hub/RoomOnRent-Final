import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import RoomCard from "../components/RoomCard";
import EmptyState from "../components/EmptyState";
import LoadingCards from "../components/LoadingCards";
import api, { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function FavouritesPage() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const load = () => api.get("/favourites").then(({ data }) => setRooms(data.rooms)).catch((error) => showToast(getErrorMessage(error), "error")).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);
  const remove = async (id) => {
    try { await api.post(`/rooms/${id}/favourite`); setRooms((items) => items.filter((room) => room._id !== id)); showToast("Removed from your saved rooms."); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
  };
  return <main className="page-content"><div className="container"><div className="page-intro"><span className="eyebrow"><Heart size={14} /> YOUR LITTLE SHORTLIST</span><h1>Places you <em>liked.</em></h1><p>Keep your favourite rooms close while you decide what feels right.</p></div>
    {loading ? <LoadingCards /> : rooms.length ? <div className="room-grid favourites-grid">{rooms.map((room) => <RoomCard key={room._id} room={room} isFavourite onFavourite={remove} />)}</div> : <EmptyState title="Your shortlist starts here" description="Tap the little heart on any room to save it for later." />}
  </div></main>;
}
