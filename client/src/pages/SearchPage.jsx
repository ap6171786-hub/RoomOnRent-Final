import { useEffect, useMemo, useState } from "react";
import { Filter, ListFilter, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import RoomCard from "../components/RoomCard";
import SearchBar from "../components/SearchBar";
import LoadingCards from "../components/LoadingCards";
import EmptyState from "../components/EmptyState";
import api, { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";

const amenityOptions = ["Air conditioning", "Parking", "Wi-Fi", "Meals included"];
const filterDefaults = { city: "", locality: "", roomType: "", minRent: "", maxRent: "", furnishing: "", food: "", genderPreference: "", sharing: "", minBathrooms: "", availableFrom: "", amenities: "", sort: "recent" };

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => Object.fromEntries(Object.keys(filterDefaults).map((key) => [key, searchParams.get(key) || filterDefaults[key]])));
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [favourites, setFavourites] = useState(new Set());
  const { showToast } = useToast();

  useEffect(() => {
    const next = { ...filterDefaults };
    for (const key of Object.keys(next)) next[key] = searchParams.get(key) || next[key];
    setFilters(next);
  }, [searchParams]);

  const query = useMemo(() => {
    const params = Object.fromEntries(searchParams.entries());
    return Object.fromEntries(Object.entries({ ...params, ...filters }).filter(([, value]) => value !== ""));
  }, [filters, searchParams]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    api.get("/rooms", { params: query }).then(({ data }) => {
      if (!live) return;
      setRooms(data.rooms);
      setTotal(data.pagination.total);
    }).catch((error) => { if (live) showToast(getErrorMessage(error), "error"); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [query, showToast]);

  const change = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    const params = Object.fromEntries(searchParams.entries());
    if (value) params[key] = value; else delete params[key];
    setSearchParams(params, { replace: true });
  };
  const clearFilters = () => { setFilters(filterDefaults); setSearchParams(searchParams.get("q") ? { q: searchParams.get("q") } : {}); };
  const toggleFavourite = async (roomId) => {
    try {
      const { data } = await api.post(`/rooms/${roomId}/favourite`);
      setFavourites((previous) => {
        const next = new Set(previous);
        if (data.favourite) next.add(roomId); else next.delete(roomId);
        return next;
      });
    } catch { showToast("Sign in to save rooms.", "error"); }
  };

  const filtersContent = <>
    <label className="filter-label">City<input value={filters.city} onChange={(event) => change("city", event.target.value)} placeholder="Any city" /></label>
    <label className="filter-label">Locality<input value={filters.locality} onChange={(event) => change("locality", event.target.value)} placeholder="Neighbourhood" /></label>
    <label className="filter-label">Room type<select value={filters.roomType} onChange={(event) => change("roomType", event.target.value)}><option value="">Any type</option><option>Private room</option><option>Shared room</option><option>PG</option><option>1 BHK</option><option>2 BHK</option><option>3+ BHK</option></select></label>
    <div className="filter-range"><label className="filter-label">Min rent<input type="number" min="0" value={filters.minRent} onChange={(event) => change("minRent", event.target.value)} placeholder="₹0" /></label><label className="filter-label">Max rent<input type="number" min="0" value={filters.maxRent} onChange={(event) => change("maxRent", event.target.value)} placeholder="No limit" /></label></div>
    <label className="filter-label">Furnishing<select value={filters.furnishing} onChange={(event) => change("furnishing", event.target.value)}><option value="">Any</option><option>Unfurnished</option><option>Semi-furnished</option><option>Fully furnished</option></select></label>
    <label className="filter-label">Food<select value={filters.food} onChange={(event) => change("food", event.target.value)}><option value="">Any</option><option>Not included</option><option>Vegetarian</option><option>Veg and non-veg</option></select></label>
    <label className="filter-label">Gender preference<select value={filters.genderPreference} onChange={(event) => change("genderPreference", event.target.value)}><option value="">Any</option><option>Women</option><option>Men</option></select></label>
    <label className="filter-label">Sharing<select value={filters.sharing} onChange={(event) => change("sharing", event.target.value)}><option value="">Any</option><option>Private</option><option>2 sharing</option><option>3 sharing</option><option>4+ sharing</option></select></label>
    <label className="filter-label">Minimum bathrooms<select value={filters.minBathrooms} onChange={(event) => change("minBathrooms", event.target.value)}><option value="">Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option></select></label>
    <label className="filter-label">Move-in date<input type="date" value={filters.availableFrom} onChange={(event) => change("availableFrom", event.target.value)} /></label>
    <fieldset className="amenity-filters"><legend>Amenities</legend>{amenityOptions.map((amenity) => {
      const selected = filters.amenities.split(",").filter(Boolean);
      return <label key={amenity}><input type="checkbox" checked={selected.includes(amenity)} onChange={(event) => {
        const next = event.target.checked ? [...selected, amenity] : selected.filter((item) => item !== amenity);
        change("amenities", next.join(","));
      }} />{amenity}</label>;
    })}</fieldset>
  </>;

  return <main className="page-content search-page"><div className="container">
    <div className="page-intro"><span className="eyebrow">A ROOM THAT GETS YOU</span><h1>Find the place <em>that feels right.</em></h1><p>Good rooms, good people, and no brokerage in sight.</p></div>
    <SearchBar compact />
    <div className="search-results-heading"><div><span className="eyebrow">ROOMS FOR YOU</span><h2>{loading ? "Finding your next place…" : `${total} ${total === 1 ? "place" : "places"} to call home`}</h2></div>
      <div className="search-result-actions"><button className="button button-secondary mobile-filter-toggle" onClick={() => setShowFilters(true)} type="button"><SlidersHorizontal size={16} /> Filters</button>
        <label className="sort-control"><ListFilter size={16} /><span>Sort by</span><select value={filters.sort} onChange={(event) => change("sort", event.target.value)}><option value="relevance">Most relevant</option><option value="recent">Recently added</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label>
      </div>
    </div>
    <div className="search-layout"><aside className={`filter-sidebar ${showFilters ? "filter-sidebar-open" : ""}`}><div className="filter-sidebar-head"><h3><Filter size={17} /> Filters</h3><button className="icon-button" aria-label="Close filters" onClick={() => setShowFilters(false)} type="button"><X size={19} /></button></div>{filtersContent}<button className="text-link clear-filter" onClick={clearFilters} type="button"><RotateCcw size={14} /> Clear all</button></aside>
      <div className="search-room-results">{loading ? <LoadingCards count={6} /> : rooms.length ?
        <div className="room-grid">{rooms.map((room) => <RoomCard key={room._id} room={room} isFavourite={favourites.has(room._id)} onFavourite={toggleFavourite} />)}</div> :
          <EmptyState title="No rooms match those filters" description="Try widening your budget or clearing a filter to see more options." action={clearFilters} actionLabel="Clear filters" />}
      </div>
    </div>
  </div></main>;
}
