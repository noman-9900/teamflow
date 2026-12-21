import { useEffect, useState } from "react";
import {
  Check,
  Laptop,
  LayoutGrid,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
} from "lucide-react";
import Navbar from "../components/Navbar";
import "./WebsiteSettings.css";

const STORAGE_KEY = "teamflow_preferences";

const DEFAULT_PREFERENCES = { theme: "system", density: "comfortable" };

const readPreferences = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      theme: ["light", "dark", "system"].includes(stored.theme) ? stored.theme : DEFAULT_PREFERENCES.theme,
      density: ["comfortable", "compact"].includes(stored.density) ? stored.density : DEFAULT_PREFERENCES.density,
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
};

const previewPreferences = (preferences) => {
  const resolved = preferences.theme === "system"
    ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
    : preferences.theme;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.density = preferences.density;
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

const themes = [
  { id: "light", label: "Light", description: "Clean and bright", Icon: Sun },
  { id: "dark", label: "Dark", description: "Easy on the eyes", Icon: Moon },
  { id: "system", label: "System", description: "Match your device", Icon: Laptop },
];

const densities = [
  { id: "comfortable", label: "Comfortable", description: "More space between elements" },
  { id: "compact", label: "Compact", description: "See more at a glance" },
];

function ThemePreview({ theme }) {
  return (
    <span className={`website-theme-preview website-theme-preview-${theme}`} aria-hidden="true">
      <span className="website-preview-sidebar"><i /><i /><i /></span>
      <span className="website-preview-content">
        <i className="website-preview-topline" />
        <i className="website-preview-card" />
        <i className="website-preview-card short" />
      </span>
    </span>
  );
}

export default function WebsiteSettings() {
  const [preferences, setPreferences] = useState(readPreferences);
  const [saved, setSaved] = useState(readPreferences);
  const [success, setSuccess] = useState("");

  const dirty = preferences.theme !== saved.theme || preferences.density !== saved.density;

  useEffect(() => {
    const persisted = readPreferences();
    applyPreferences(persisted);
    return () => applyPreferences(readPreferences());
  }, []);

  const updatePreference = (key, value) => {
    const next = { ...preferences, [key]: value };
    previewPreferences(next);
    setPreferences(next);
    setSuccess("");
  };

  const save = () => {
    applyPreferences(preferences);
    setSaved(preferences);
    setSuccess("Your appearance preferences have been saved.");
  };

  const reset = () => {
    const defaults = { ...DEFAULT_PREFERENCES };
    setPreferences(defaults);
    applyPreferences(defaults);
    setSaved(defaults);
    setSuccess("Default appearance restored.");
  };

  return (
    <>
      <Navbar />
      <main className="container app-content-page website-settings-page">
        <div className="website-settings-heading">
          <div>
            <div className="website-settings-kicker"><Sparkles size={14} /> YOUR WORKSPACE, YOUR WAY</div>
            <h1>Website settings</h1>
            <p>Make TeamFlow feel right for you. These preferences apply across your experience on this device.</p>
          </div>
          <div className="website-settings-heading-icon"><LayoutGrid size={25} /></div>
        </div>

        {success && (
          <div className="website-settings-success" role="status">
            <Check size={17} /> {success}
          </div>
        )}

        <section className="website-settings-section">
          <div className="website-section-heading">
            <span className="website-section-icon"><Sun size={18} /></span>
            <div>
              <h2>Appearance</h2>
              <p>Choose the look that works best for you.</p>
            </div>
          </div>

          <div className="website-theme-grid">
            {themes.map(({ id, label, description, Icon }) => (
              <label key={id} className={`website-theme-option${preferences.theme === id ? " is-selected" : ""}`}>
                <input
                  type="radio"
                  name="theme"
                  value={id}
                  checked={preferences.theme === id}
                  onChange={() => updatePreference("theme", id)}
                />
                <ThemePreview theme={id} />
                <span className="website-option-copy">
                  <span className="website-option-title"><Icon size={16} /> {label}</span>
                  <span className="website-option-description">{description}</span>
                </span>
                <span className="website-option-check"><Check size={13} /></span>
              </label>
            ))}
          </div>
        </section>

        <section className="website-settings-section">
          <div className="website-section-heading">
            <span className="website-section-icon"><LayoutGrid size={18} /></span>
            <div>
              <h2>Layout density</h2>
              <p>Control how much space appears between interface elements.</p>
            </div>
          </div>

          <div className="website-density-grid">
            {densities.map(({ id, label, description }) => (
              <label key={id} className={`website-density-option${preferences.density === id ? " is-selected" : ""}`}>
                <input
                  type="radio"
                  name="density"
                  value={id}
                  checked={preferences.density === id}
                  onChange={() => updatePreference("density", id)}
                />
                <span className={`website-density-illustration website-density-${id}`} aria-hidden="true">
                  <i /><i /><i />
                </span>
                <span className="website-density-copy">
                  <strong>{label}</strong>
                  <small>{description}</small>
                </span>
                <span className="website-option-check"><Check size={13} /></span>
              </label>
            ))}
          </div>
        </section>

        <div className="website-settings-footer">
          <div className="website-save-status">
            <span className={`website-save-dot${dirty ? " is-dirty" : ""}`} />
            <span>{dirty ? "You have unsaved changes" : "All preferences are up to date"}</span>
          </div>
          <div className="website-settings-actions">
            <button type="button" className="button-secondary" onClick={reset}>
              <RotateCcw size={15} /> Reset defaults
            </button>
            <button type="button" onClick={save} disabled={!dirty}>
              <Check size={15} /> Save changes
            </button>
          </div>
        </div>
      </main>
    </>
  );
}
