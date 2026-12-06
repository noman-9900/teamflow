import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";

const STORAGE_KEY = "teamflow_preferences";
const defaults = { theme: "system", density: "comfortable" };

const readPreferences = () => {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") }; }
  catch { return defaults; }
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

const options = {
  theme: [{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }, { value: "system", label: "System" }],
  density: [{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }],
};

function ChoiceGroup({ name, value, choices, onChange }) {
  return (
    <div className={"website-setting-options website-setting-options-" + name}>
      {choices.map((choice) => (
        <label className={"website-setting-option" + (value === choice.value ? " is-selected" : "")} key={choice.value}>
          <input type="radio" name={name} value={choice.value} checked={value === choice.value} onChange={() => onChange(choice.value)} />
          <span className="website-setting-radio" aria-hidden="true" />
          <span className="website-setting-option-label">{choice.label}</span>
          <span className="website-setting-check" aria-hidden="true">✓</span>
        </label>
      ))}
    </div>
  );
}

export default function WebsiteSettings() {
  const [preferences, setPreferences] = useState(readPreferences);
  const [saved, setSaved] = useState(readPreferences);
  const [success, setSuccess] = useState("");
  const dirty = preferences.theme !== saved.theme || preferences.density !== saved.density;

  useEffect(() => { applyPreferences(readPreferences()); }, []);
  const updatePreference = (key, value) => {
    setPreferences((current) => ({ ...current, [key]: value }));
    setSuccess("");
  };
  const save = () => {
    applyPreferences(preferences);
    setSaved(preferences);
    setSuccess("Your appearance preferences have been saved.");
  };
  const reset = () => {
    setPreferences(defaults);
    applyPreferences(defaults);
    setSaved(defaults);
    setSuccess("Default preferences restored.");
  };

  return (
    <>
      <Navbar />
      <main className="container app-content-page website-settings-page">
        <header className="website-settings-header">
          <div><span className="eyebrow">PREFERENCES</span><h1>Website settings</h1><p>Make TeamFlow feel right for the way you work.</p></div>
          <div className="website-settings-header-mark" aria-hidden="true">⚙</div>
        </header>
        {success && <p className="website-settings-success" role="status">{success}</p>}
        <section className="website-settings-card">
          <div className="website-settings-card-heading"><div className="website-settings-card-icon" aria-hidden="true">◐</div><div><h2>Appearance</h2><span>Theme</span></div></div>
          <ChoiceGroup name="theme" value={preferences.theme} choices={options.theme} onChange={(value) => updatePreference("theme", value)} />
        </section>
        <section className="website-settings-card">
          <div className="website-settings-card-heading"><div className="website-settings-card-icon" aria-hidden="true">☷</div><div><h2>Layout density</h2><span>Interface spacing</span></div></div>
          <ChoiceGroup name="density" value={preferences.density} choices={options.density} onChange={(value) => updatePreference("density", value)} />
        </section>
        <footer className="website-settings-footer">
          <div className="website-settings-save-status"><span className={"website-settings-status-dot" + (dirty ? " is-pending" : "")} /><span>{dirty ? "Unsaved changes" : "All changes saved"}</span></div>
          <div className="website-settings-actions"><button type="button" className="button-secondary" onClick={reset} disabled={!dirty && !success}>Reset</button><button type="button" onClick={save} disabled={!dirty}>Save changes</button></div>
        </footer>
      </main>
    </>
  );
}
