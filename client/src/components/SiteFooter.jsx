import { ArrowUpRight, Instagram, Linkedin, Twitter } from "lucide-react";
import { Link } from "react-router-dom";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand"><Link to="/" className="brand"><span className="brand-mark"><span /></span><span>room<span className="brand-accent">on</span>rent</span></Link>
          <p>Good rooms. Good people.<br />A better way to find your next home.</p>
          <div className="footer-socials"><a href="https://www.instagram.com/" aria-label="Instagram"><Instagram size={17} /></a><a href="https://www.linkedin.com/" aria-label="LinkedIn"><Linkedin size={17} /></a><a href="https://twitter.com/" aria-label="Twitter"><Twitter size={17} /></a></div>
        </div>
        <div className="footer-column"><strong>Discover</strong><Link to="/search">Find a room</Link><Link to="/assistant">Room assistant</Link><Link to="/search?roomType=PG">PG & co-living</Link></div>
        <div className="footer-column"><strong>For owners</strong><Link to="/owner/new">List your property</Link><Link to="/dashboard">Manage requests</Link><a href="#how-it-works">How it works</a></div>
        <div className="footer-note"><span>ROOM TO BE YOU</span><h3>Your next chapter<br />starts with a key.</h3><Link to="/search">Find your place <ArrowUpRight size={16} /></Link></div>
      </div>
      <div className="container footer-bottom"><span>© {new Date().getFullYear()} RoomOnRent. Made for finding a place to call yours.</span><span>Built for better beginnings.</span></div>
    </footer>
  );
}
