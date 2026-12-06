import { useCallback, useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const response = await api.get("/notifications");
      setNotifications(response.data.data.notifications || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Defer the initial request to the microtask queue so the effect does not
    // synchronously trigger state updates during React's effect flush.
    Promise.resolve().then(load);
  }, [load]);

  const markRead = async (id) => {
    setBusy(true);
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((items) => items.map((item) => item.id === id ? { ...item, isRead: true } : item));
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not update notification.");
    } finally { setBusy(false); }
  };

  const markAllRead = async () => {
    setBusy(true);
    try {
      await api.patch("/notifications/read-all");
      setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not update notifications.");
    } finally { setBusy(false); }
  };

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  return (
    <>
      <Navbar />
      <main className="container app-content-page">
        <div className="page-heading app-page-heading">
          <div><p className="eyebrow">UPDATES</p><h1>Notifications</h1><p className="muted">{unreadCount} unread notifications</p></div>
          <button type="button" className="button-secondary" disabled={!unreadCount || busy} onClick={markAllRead}>Mark all as read</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {loading ? <p className="loading">Loading notifications...</p> : notifications.length === 0 ? (
          <div className="empty-state dashboard-empty"><h3>You're all caught up</h3><p>New task and workspace updates will appear here.</p></div>
        ) : (
          <section className="notification-list">
            {notifications.map((item) => (
              <article className={`notification-row ${item.isRead ? "notification-read" : "notification-unread"}`} key={item.id}>
                <span className="notification-indicator" aria-hidden="true" />
                <div className="notification-copy"><p>{item.message}</p><span>{item.workspace?.name}{item.project?.name ? ` · ${item.project.name}` : ""}{item.task?.title ? ` · ${item.task.title}` : ""}</span><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time></div>
                {!item.isRead && <button type="button" className="button-secondary" disabled={busy} onClick={() => markRead(item.id)}>Mark read</button>}
              </article>
            ))}
          </section>
        )}
      </main>
    </>
  );
}
