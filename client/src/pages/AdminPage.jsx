import { useEffect, useState } from "react";
import { ArrowUpRight, Flag, Home, Users } from "lucide-react";
import api, { getErrorMessage } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function AdminPage() {
  const [overview, setOverview] = useState(null);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [tab, setTab] = useState("Overview");
  const { showToast } = useToast();
  useEffect(() => {
    Promise.all([api.get("/admin/overview"), api.get("/admin/reports"), api.get("/admin/users")])
      .then(([stats, reportData, userData]) => { setOverview(stats.data); setReports(reportData.data.reports); setUsers(userData.data.users); })
      .catch((error) => showToast(getErrorMessage(error), "error"));
  }, [showToast]);
  const moderate = async (id, status) => {
    try { await api.patch(`/admin/reports/${id}`, { status }); showToast(status === "reviewed" ? "Listing removed after review." : "Report dismissed."); setReports((items) => items.filter((item) => item._id !== id)); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
  };
  const changeRole = async (user) => {
    const role = user.role === "admin" ? "user" : "admin";
    try { await api.patch(`/admin/users/${user._id}/role`, { role }); showToast(`Updated ${user.name}'s role.`); setUsers((items) => items.map((item) => item._id === user._id ? { ...item, role } : item)); }
    catch (error) { showToast(getErrorMessage(error), "error"); }
  };
  return <main className="page-content"><div className="container admin-page"><div className="page-intro"><span className="eyebrow">ROOMONRENT OPERATIONS</span><h1>Good stewardship <em>starts here.</em></h1><p>Review the health of the community and take action when it needs you.</p></div>
    <div className="admin-tabs">{["Overview", "Listing reports", "Users"].map((item) => <button key={item} type="button" className={item === tab ? "admin-tab-active" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
    {!overview ? <div className="dashboard-loading"><span className="spinner-border" role="status" /> Loading operations…</div> : tab === "Overview" ? <><div className="dashboard-stat-grid admin-stats"><Stat icon={<Users size={19} />} label="Community members" value={overview.stats.users} /><Stat icon={<Home size={19} />} label="Active room listings" value={overview.stats.activeListings} /><Stat icon={<ArrowUpRight size={19} />} label="Booking requests" value={overview.stats.bookings} /><Stat icon={<Flag size={19} />} label="Reports to review" value={overview.stats.pendingReports} /></div><section className="admin-section"><h2>Recent booking requests</h2>{overview.recentBookings.map((booking) => <div className="admin-row" key={booking._id}><span>{booking.tenant?.name || "A renter"} requested <strong>{booking.room?.title || "a removed room"}</strong></span><span>{booking.status}</span></div>)}</section></> :
      tab === "Listing reports" ? <section className="admin-section"><h2>Reports that need a look</h2>{reports.length ? reports.map((report) => <div className="admin-report" key={report._id}><div><strong>{report.reason}</strong><p>{report.details || "No additional details."}</p><small>Reported by {report.reporter?.name} · {report.room?.title || "Listing unavailable"}</small></div><div><button className="button button-primary button-small" onClick={() => moderate(report._id, "reviewed")}>Remove listing</button><button className="button button-secondary button-small" onClick={() => moderate(report._id, "dismissed")}>Dismiss</button></div></div>) : <p className="muted-copy">All clear. No open reports right now.</p>}</section> :
        <section className="admin-section"><h2>People in the community</h2><div className="admin-user-list">{users.map((user) => <div className="admin-row" key={user._id}><span><strong>{user.name}</strong><small>{user.email}</small></span><span>{user.role}</span><button className="button button-quiet button-small" onClick={() => changeRole(user)}>{user.role === "admin" ? "Remove admin" : "Make admin"}</button></div>)}</div></section>}
  </div></main>;
}

function Stat({ icon, label, value }) {
  return <div className="dashboard-stat"><span className="dashboard-stat-icon lavender">{icon}</span><span>{label}</span><strong>{value}</strong><small>Current total</small></div>;
}
