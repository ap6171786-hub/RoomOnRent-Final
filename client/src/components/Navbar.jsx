import { useState } from "react";
import { Bell, ChevronDown, Heart, HousePlus, LogOut, Menu, Moon, Sun, UserRound, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useNotifications } from "../hooks/useNotifications";
import { formatDate } from "../utils/format";
import { useToast } from "../context/ToastContext";

export default function Navbar() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications(user);
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const navigate = useNavigate();

  const logout = async () => {
    try { await signOut(); navigate("/"); }
    catch { showToast("Could not sign out. Try again.", "error"); }
  };
  const markNotification = async (notification) => {
    if (notification.readAt) return;
    try { await markRead(notification._id); }
    catch { showToast("Couldn't update notification.", "error"); }
  };
  const markAllNotifications = async () => {
    try { await markAllRead(); }
    catch { showToast("Couldn't update notifications.", "error"); }
  };

  return (
    <header className="site-header">
      <nav className="navbar-container container">
        <Link to="/" className="brand" aria-label="RoomOnRent home"><span className="brand-mark"><span /></span><span>room<span className="brand-accent">on</span>rent</span></Link>
        <div className={`nav-links ${menuOpen ? "nav-links-open" : ""}`}>
          <NavLink to="/search" onClick={() => setMenuOpen(false)}>Explore rooms</NavLink>
          <NavLink to="/assistant" onClick={() => setMenuOpen(false)}>AI assistant</NavLink>
          {user && <NavLink to="/dashboard" onClick={() => setMenuOpen(false)}>My dashboard</NavLink>}
        </div>
        <div className="nav-actions">
          <button type="button" className="icon-button theme-toggle" aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} onClick={toggleTheme}>
            {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          {user ? <>
            <div className="notification-wrap">
              <button type="button" className="icon-button notification-button" aria-label={`Notifications, ${unreadCount} unread`} onClick={() => setNoticeOpen((open) => !open)}>
                <Bell size={19} />{unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>}
              </button>
              {noticeOpen && <div className="notification-menu">
                <div className="notification-menu-head"><strong>Notifications</strong><button onClick={markAllNotifications} type="button">Mark all read</button></div>
                {notifications.length ? notifications.slice(0, 7).map((notification) => (
                  <button type="button" className={`notification-item ${notification.readAt ? "" : "notification-unread"}`} key={notification._id}
                    onClick={() => { markNotification(notification); setNoticeOpen(false); if (notification.data?.roomId) navigate(`/rooms/${notification.data.roomId}`); }}>
                    <span className="notification-dot" /><span><strong>{notification.title}</strong><small>{notification.message}</small><small>{formatDate(notification.createdAt)}</small></span>
                  </button>
                )) : <p className="notification-empty">You're all caught up.</p>}
              </div>}
            </div>
            <Link to="/owner/new" className="button button-secondary nav-listing"><HousePlus size={16} /> List a room</Link>
            <div className="profile-menu">
              <button className="profile-trigger" type="button" onClick={() => setMenuOpen((open) => !open)}>
                <span className="avatar">{user.avatar ? <img src={user.avatar} alt="" /> : user.name.charAt(0).toUpperCase()}</span><ChevronDown size={14} />
              </button>
              {menuOpen && <div className="profile-dropdown">
                <div className="profile-dropdown-heading"><strong>{user.name}</strong><small>{user.email}</small></div>
                <Link to="/dashboard" onClick={() => setMenuOpen(false)}><UserRound size={16} /> Dashboard</Link>
                <Link to="/favourites" onClick={() => setMenuOpen(false)}><Heart size={16} /> Saved rooms</Link>
                {user.role === "admin" && <Link to="/admin" onClick={() => setMenuOpen(false)}>Admin overview</Link>}
                <button onClick={logout} type="button"><LogOut size={16} /> Sign out</button>
              </div>}
            </div>
          </> : <>
            <Link to="/login" className="nav-signin">Sign in</Link><Link to="/signup" className="button button-primary nav-join">Get started</Link>
          </>}
          <button type="button" className="icon-button nav-mobile-toggle" aria-label={menuOpen ? "Close menu" : "Open menu"} onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>
    </header>
  );
}
