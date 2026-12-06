import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";

const STORAGE_KEY = "teamflow_preferences";
const readPreferences = () => {
  try { return { theme: "system", density: "comfortable", ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") }; }
  catch { return { theme: "system", density: "comfortable" }; }
};
const applyPreferences = (preferences) => {
  const resolved = preferences.theme === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : preferences.theme;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.density = preferences.density;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  window.dispatchEvent(new Event("teamflow:settings-changed"));
};

export default function WebsiteSettings() {
  const [preferences, setPreferences] = useState(readPreferences);
  const [saved, setSaved] = useState(readPreferences);
  const [success, setSuccess] = useState("");
  const dirty = preferences.theme !== saved.theme || preferences.density !== saved.density;
  useEffect(() => { applyPreferences(readPreferences()); }, []);
  const save = () => { applyPreferences(preferences); setSaved(preferences); setSuccess("Appearance settings saved."); };
  const reset = () => { const defaults = { theme: "system", density: "comfortable" }; setPreferences(defaults); applyPreferences(defaults); setSaved(defaults); setSuccess("Default appearance restored."); };
  return <><Navbar /><main className="container app-content-page">
    <div className="page-heading"><div><p className="eyebrow">PREFERENCES</p><h1>Website settings</h1><p className="muted">Personalize how TeamFlow looks and feels on this device.</p></div></div>
    {success && <p className="success" role="status">{success}</p>}
    <section className="panel account-settings-card"><h2>Appearance</h2><p className="muted">Choose a theme for the entire TeamFlow application.</p>
      <div className="setting-choice-group"><label className={`setting-choice${preferences.theme === "light" ? " selected" : ""}`}><input type="radio" name="theme" value="light" checked={preferences.theme === "light"} onChange={() => setPreferences((p) => ({ ...p, theme: "light" }))} /><span><strong>Light</strong><small>Bright surfaces and dark text</small></span></label>
      <label className={`setting-choice${preferences.theme === "dark" ? " selected" : ""}`}><input type="radio" name="theme" value="dark" checked={preferences.theme === "dark"} onChange={() => setPreferences((p) => ({ ...p, theme: "dark" }))} /><span><strong>Dark</strong><small>Low-light interface</small></span></label>
      <label className={`setting-choice${preferences.theme === "system" ? " selected" : ""}`}><input type="radio" name="theme" value="system" checked={preferences.theme === "system"} onChange={() => setPreferences((p) => ({ ...p, theme: "system" }))} /><span><strong>System</strong><small>Follow your device preference</small></span></label></div>
    </section>
    <section className="panel account-settings-card"><h2>Layout density</h2><p className="muted">Choose the amount of space between interface elements.</p><div className="setting-choice-group"><label className={`setting-choice${preferences.density === "comfortable" ? " selected" : ""}`}><input type="radio" name="density" checked={preferences.density === "comfortable"} onChange={() => setPreferences((p) => ({ ...p, density: "comfortable" }))} /><span><strong>Comfortable</strong><small>More breathing room</small></span></label><label className={`setting-choice${preferences.density === "compact" ? " selected" : ""}`}><input type="radio" name="density" checked={preferences.density === "compact"} onChange={() => setPreferences((p) => ({ ...p, density: "compact" }))} /><span><strong>Compact</strong><small>More content on screen</small></span></label></div>
    </section>
    <div className="settings-save-row"><span className="muted">{dirty ? "You have unsaved changes." : "Your preferences are up to date."}</span><div><button type="button" className="button-secondary" onClick={reset}>Reset defaults</button> <button type="button" onClick={save} disabled={!dirty}>Save changes</button></div></div>
  </main></>;
}
