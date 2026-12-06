import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import Navbar from "../components/Navbar";

const events = [
  ["TASK_ASSIGNED", "Task assigned", "When a task is assigned to you"],
  ["COMMENT_MENTION", "Mentioned in a comment", "When a teammate mentions you"],
  ["TASK_DUE_REMINDER", "Task due reminder", "A reminder before a task deadline"],
  ["WORKSPACE_INVITATION", "Workspace invitation", "When you receive a workspace invitation"],
  ["PROJECT_UPDATED", "Project updates", "Important changes in your projects"],
];

const defaults = Object.fromEntries(events.map(([key]) => [key, { inAppEnabled: true, emailEnabled: true }]));

export default function NotificationSettings() {
  const [preferences, setPreferences] = useState(defaults);
  const [saved, setSaved] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/notification-preferences").then(({ data }) => {
      if (!active) return;
      const next = { ...defaults };
      for (const item of data.data.preferences || []) next[item.eventType] = {
        inAppEnabled: item.inAppEnabled,
        emailEnabled: item.emailEnabled,
      };
      setPreferences(next);
      setSaved(next);
    }).catch((err) => setError(err.response?.data?.error?.message || "Could not load preferences."))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const dirty = useMemo(() => JSON.stringify(preferences) !== JSON.stringify(saved), [preferences, saved]);
  const update = (eventType, key, value) => {
    setPreferences((current) => ({ ...current, [eventType]: { ...current[eventType], [key]: value } }));
    setSuccess("");
  };

  const save = async () => {
    setSaving(true); setError(""); setSuccess("");
    try {
      await Promise.all(events.map(([eventType]) => api.patch(
        `/notification-preferences/${eventType}`,
        preferences[eventType],
      )));
      setSaved(preferences);
      setSuccess("Your notification preferences have been saved.");
    } catch (err) {
      setError(err.response?.data?.error?.message || "Some preferences could not be saved. Please try again.");
      try {
        const { data } = await api.get("/notification-preferences");
        const next = { ...defaults };
        for (const item of data.data.preferences || []) next[item.eventType] = { inAppEnabled: item.inAppEnabled, emailEnabled: item.emailEnabled };
        setSaved(next);
      } catch { /* Keep the last confirmed snapshot if refresh fails. */ }
    } finally { setSaving(false); }
  };

  return <><Navbar /><main className="container app-content-page">
    <div className="page-heading"><div><p className="eyebrow">PERSONAL SETTINGS</p><h1>Notification preferences</h1><p className="muted">Choose how TeamFlow keeps you updated.</p></div></div>
    {error && <p className="error" role="alert">{error}</p>}{success && <p className="success" role="status">{success}</p>}
    {loading ? <p className="loading">Loading preferences...</p> : <section className="panel notification-settings-panel">
      <div className="preference-row preference-heading"><strong>Activity</strong><strong>In-app</strong><strong>Email</strong></div>
      {events.map(([eventType, label, description]) => {
        const pref = preferences[eventType] || defaults[eventType];
        return <div className="preference-row" key={eventType}>
          <div className="preference-event"><strong>{label}</strong><small>{description}</small></div>
          <label><input type="checkbox" checked={pref.inAppEnabled} onChange={(e) => update(eventType, "inAppEnabled", e.target.checked)} /><span className="sr-only">In-app {label}</span></label>
          <label><input type="checkbox" checked={pref.emailEnabled} onChange={(e) => update(eventType, "emailEnabled", e.target.checked)} /><span className="sr-only">Email {label}</span></label>
        </div>;
      })}
      <div className="settings-save-row"><span className="muted">{dirty ? "You have unsaved changes." : "All changes are saved."}</span><button type="button" onClick={save} disabled={!dirty || saving}>{saving ? "Saving..." : "Save changes"}</button></div>
    </section>}
  </main></>;
}
