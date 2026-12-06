import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
export default function ActivityFeed() {
  const { workspaceId } = useParams();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { let active = true; api.get(`/workspaces/${workspaceId}/activity`).then(({ data }) => { if (active) setActivities(data.data.activities || []); }).catch((err) => { if (active) setError(err.response?.data?.error?.message || "Could not load activity."); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [workspaceId]);
  return <><Navbar /><main className="container app-content-page"><div className="page-heading"><div><p className="eyebrow">WORKSPACE HISTORY</p><h1>Activity</h1><p className="muted">Recent changes across this workspace.</p></div></div>{error && <p className="error" role="alert">{error}</p>}{loading ? <p className="loading">Loading activity...</p> : activities.length === 0 ? <div className="empty-state"><h3>No activity yet</h3><p>Project and task updates will appear here.</p></div> : <section className="notification-list">{activities.map((item) => <article className="notification-row" key={item.id}><div className="notification-copy"><p><strong>{item.user?.name || "TeamFlow"}</strong> {item.action.replaceAll("_", " ")}</p><span>{item.entityType} · {new Date(item.createdAt).toLocaleString()}</span></div></article>)}</section>}</main></>;
}
