import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowRight, BadgeCheck, Building2, Check, ChevronRight, Heart, House, KeyRound, MessageCircle, Search, ShieldCheck, Sparkles, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import RoomCard from "../components/RoomCard";
import SearchBar from "../components/SearchBar";
import LoadingCards from "../components/LoadingCards";
import EmptyState from "../components/EmptyState";
import api from "../services/api";
import { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";

const cityHighlights = [
  { city: "Bengaluru", note: "For the curious", image: "photo-1596178065887-1198b6148b2b" },
  { city: "Mumbai", note: "For the ambitious", image: "photo-1570168007204-dfb528c6958f" },
  { city: "Pune", note: "For the easygoing", image: "photo-1600210492486-724fe5c67fb0" },
  { city: "Hyderabad", note: "For the makers", image: "photo-1600607687939-ce8a6c25118c" }
];

export default function HomePage() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  useEffect(() => {
    api.get("/rooms", { params: { limit: 6, sort: "recent" } })
      .then(({ data }) => setRooms(data.rooms))
      .catch((error) => showToast(getErrorMessage(error), "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <>
      <main>
        <section className="hero-section">
          <div className="hero-blob hero-blob-one" /><div className="hero-blob hero-blob-two" />
          <div className="container hero-layout">
            <div className="hero-copy">
              <span className="hero-kicker"><span className="kicker-dot" /> A better way to find your place</span>
              <h1>Find your perfect room, <em>without brokerage.</em></h1>
              <p>Thoughtful spaces, genuine people, and a fresh start that feels right. Home is closer than you think.</p>
              <div className="hero-trust"><span><ShieldCheck size={16} /> No brokerage</span><span><BadgeCheck size={16} /> Verified listings</span></div>
            </div>
            <div className="hero-art">
              <div className="hero-image-frame"><img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1100&q=85" alt="Sunlit living room with warm, inviting decor" loading="eager" />
                <div className="hero-image-stamp"><span>ROOM TO</span><strong>be you</strong><span>EST. 2024</span></div>
              </div>
              <div className="floating-note note-top"><span className="floating-icon"><House size={16} /></span><span><strong>Zero brokerage</strong><small>Always, for everyone</small></span></div>
              <div className="floating-note note-bottom"><span className="floating-photo"><Heart size={15} /></span><span><strong>Find a place to call yours</strong><small>Without the brokerage</small></span><Sparkles size={17} className="note-sparkle" /></div>
              <span className="hero-scribble">your next chapter ↙</span>
            </div>
          </div>
          <div className="container hero-search-wrap"><SearchBar /></div>
          <div className="container hero-bottom"><span>Made for real life, wherever it takes you.</span><a href="#featured">Scroll to explore <ArrowDownRight size={15} /></a></div>
        </section>

        <section className="section featured-section" id="featured">
          <div className="container">
            <div className="section-heading">
              <div><span className="eyebrow">GOOD ROOMS, JUST ADDED</span><h2>A place you can picture <em>yourself in.</em></h2><p>Real listings, fresh from people who care about where you live.</p></div>
              <Link to="/search" className="text-link">Explore all rooms <ArrowRight size={17} /></Link>
            </div>
            {loading ? <LoadingCards count={3} /> : rooms.length ? <div className="room-grid">{rooms.slice(0, 3).map((room) => <RoomCard key={room._id} room={room} />)}</div> :
              <EmptyState title="Your next place is waiting" description="There aren't any active listings just yet. Check back soon or explore by location." />}
          </div>
        </section>

        <section className="section cities-section">
          <div className="container"><div className="section-heading">
            <div><span className="eyebrow">FIND YOUR CITY</span><h2>Big plans, <em>new neighbourhood.</em></h2><p>Find a room in the places that move you.</p></div>
          </div>
            <div className="city-grid">{cityHighlights.map((item, index) => (
              <Link to={`/search?city=${encodeURIComponent(item.city)}`} key={item.city} className={`city-card city-card-${index + 1}`}>
                <img src={`https://images.unsplash.com/${item.image}?auto=format&fit=crop&w=750&q=80`} alt={`${item.city} neighbourhood`} loading="lazy" />
                <span className="city-card-index">0{index + 1}</span><div><span>{item.note}</span><h3>{item.city}</h3></div><ChevronRight size={19} />
              </Link>
            ))}</div>
          </div>
        </section>

        <section className="section how-section" id="how-it-works">
          <div className="container how-layout">
            <div className="how-copy"><span className="eyebrow">A LITTLE LESS STRESS</span><h2>Good things happen <em>when it feels easy.</em></h2><p>Finding a room should be the start of something good, not another full-time job.</p><Link className="button button-primary" to="/search">Start exploring <ArrowRight size={17} /></Link><span className="how-doodle">easy does it ✳</span></div>
            <div className="steps-list">
              <div className="step-card"><span>01</span><div className="step-icon"><SearchIcon /></div><div><h3>Find your kind of place</h3><p>Filter for what matters — neighbourhood, budget, the little things.</p></div></div>
              <div className="step-card"><span>02</span><div className="step-icon"><MessageIcon /></div><div><h3>Connect, person to person</h3><p>Talk directly to the owner. No middlemen, no mystery fees.</p></div></div>
              <div className="step-card"><span>03</span><div className="step-icon"><KeyIcon /></div><div><h3>Move in and make it yours</h3><p>Send your request and let your next chapter begin.</p></div></div>
            </div>
          </div>
        </section>

        <section className="section benefits-section">
          <div className="container"><div className="benefits-top"><span className="eyebrow">BUILT FOR BOTH SIDES</span><h2>A better deal for <em>everyone.</em></h2></div>
            <div className="benefit-grid"><div className="benefit-card tenant-benefit"><span className="benefit-art"><WalletCards size={26} /></span><span className="eyebrow">FOR ROOM SEEKERS</span><h3>Find the room.<br /><em>Keep your money.</em></h3><p>Skip the agent fees, scroll the real listings, and book a place that feels like you.</p><ul><li><Check size={15} /> No brokerage, ever</li><li><Check size={15} /> Listings from real owners</li><li><Check size={15} /> Direct, secure requests</li></ul><Link to="/search" className="text-link">Find a room <ArrowRight size={16} /></Link></div>
              <div className="benefit-card owner-benefit"><span className="benefit-art"><Building2 size={26} /></span><span className="eyebrow">FOR ROOM OWNERS</span><h3>Your place, <em>your people.</em></h3><p>Find good tenants for your space. No middleman, no commission, no fuss.</p><ul><li><Check size={15} /> List for free in minutes</li><li><Check size={15} /> Review every request</li><li><Check size={15} /> Manage it all in one place</li></ul><Link to="/owner/new" className="text-link">List your room <ArrowRight size={16} /></Link></div></div>
          </div>
        </section>

        <section className="closing-cta"><div className="container closing-cta-inner"><div><span className="eyebrow">MADE FOR WHERE YOU'RE GOING</span><h2>There's room for <em>what's next.</em></h2><p>Your next home is out there. Let's find it together.</p></div><Link to="/search" className="button button-light">Find your room <ArrowRight size={17} /></Link><span className="cta-star cta-star-one">✳</span><span className="cta-star cta-star-two">✳</span></div></section>
      </main>
    </>
  );
}

function SearchIcon() { return <Search size={20} />; }
function MessageIcon() { return <MessageCircle size={20} />; }
function KeyIcon() { return <KeyRound size={20} />; }
