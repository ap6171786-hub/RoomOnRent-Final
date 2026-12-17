import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Building2, MapPin, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const recentKey = "roomonrent-recent-searches";

function HighlightedText({ value, query }) {
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return value;
  return value.split(new RegExp(`(${escaped})`, "ig")).map((part, index) =>
    part.toLowerCase() === query.trim().toLowerCase()
      ? <mark className="suggestion-highlight" key={`${part}-${index}`}>{part}</mark>
      : part
  );
}

export default function SearchBar({ compact = false }) {
  const navigate = useNavigate();
  const root = useRef(null);
  const [query, setQuery] = useState("");
  const [budget, setBudget] = useState("");
  const [roomType, setRoomType] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [recent, setRecent] = useState(() => JSON.parse(localStorage.getItem(recentKey) || "[]"));
  const [active, setActive] = useState(-1);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await api.get("/rooms/suggestions", { params: { q: query.trim() }, signal: controller.signal });
        setSuggestions(data.suggestions);
        setActive(-1);
      } catch (error) {
        if (error.name !== "CanceledError") setSuggestions([]);
      }
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [query]);

  useEffect(() => {
    const close = (event) => { if (!root.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const search = (value = query) => {
    const term = value.trim();
    const next = [term, ...recent.filter((item) => item !== term)].filter(Boolean).slice(0, 5);
    setRecent(next);
    localStorage.setItem(recentKey, JSON.stringify(next));
    const params = new URLSearchParams();
    if (term) params.set("q", term);
    if (budget) params.set("maxRent", budget);
    if (roomType) params.set("roomType", roomType);
    navigate(`/search?${params.toString()}`);
    setOpen(false);
  };

  const options = suggestions.length ? suggestions : recent.map((value) => ({ value, type: "recent" }));
  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown" && options.length) {
      event.preventDefault();
      setOpen(true);
      setActive((index) => (index + 1) % options.length);
    } else if (event.key === "ArrowUp" && options.length) {
      event.preventDefault();
      setActive((index) => (index <= 0 ? options.length - 1 : index - 1));
    } else if (event.key === "Escape") setOpen(false);
    else if (event.key === "Enter") {
      event.preventDefault();
      search(options[active]?.value || query);
    }
  };

  return (
    <div className={`search-panel ${compact ? "search-panel-compact" : ""}`} ref={root}>
      <div className="search-field location-field">
        <MapPin size={18} />
        <label htmlFor="room-location">Where do you want to live?</label>
        <input id="room-location" value={query} onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)} onKeyDown={handleKeyDown} placeholder="City, locality or property" autoComplete="off" />
        {query && <button className="clear-search" type="button" aria-label="Clear location" onClick={() => setQuery("")}><X size={15} /></button>}
        {open && options.length > 0 && (
          <div className="suggestion-menu" role="listbox">
            {!suggestions.length && <span className="suggestion-caption">RECENT SEARCHES</span>}
            {options.map((item, index) => (
              <button type="button" role="option" aria-selected={active === index} key={`${item.type}-${item.value}-${index}`}
                className={active === index ? "suggestion-active" : ""}
                onMouseEnter={() => setActive(index)} onClick={() => search(item.value)}>
                {item.type === "property" ? <Building2 size={16} /> : <MapPin size={16} />}
                <span><HighlightedText value={item.value} query={query} />{item.city ? <small>{item.locality}, {item.city}</small> : null}</span>
                {item.type === "recent" && <span className="suggestion-type">Recent</span>}
              </button>
            ))}
            {suggestions.length === 0 && recent.length === 0 && query.trim().length > 0 &&
              <p className="suggestion-empty">No suggestions yet — search all listings instead.</p>}
          </div>
        )}
      </div>
      {!compact && <>
        <div className="search-divider" />
        <div className="search-field budget-field">
          <label htmlFor="room-budget">Monthly budget</label>
          <select id="room-budget" value={budget} onChange={(event) => setBudget(event.target.value)}>
            <option value="">Any budget</option><option value="10000">Up to ₹10,000</option><option value="20000">Up to ₹20,000</option>
            <option value="35000">Up to ₹35,000</option><option value="50000">Up to ₹50,000</option><option value="75000">Up to ₹75,000</option>
          </select>
        </div>
        <div className="search-divider" />
        <div className="search-field type-field">
          <label htmlFor="room-type">Room type</label>
          <select id="room-type" value={roomType} onChange={(event) => setRoomType(event.target.value)}>
            <option value="">Any type</option><option>Private room</option><option>Shared room</option><option>PG</option><option>1 BHK</option><option>2 BHK</option>
          </select>
        </div>
      </>}
      <button type="button" className="button button-primary search-submit" onClick={() => search()}><Search size={18} /><span>Find a room</span></button>
      {!compact && <div className="search-shortcuts"><span><ArrowUp size={12} /><ArrowDown size={12} /> Navigate</span><span>↵ Select</span><span>esc Close</span></div>}
    </div>
  );
}
