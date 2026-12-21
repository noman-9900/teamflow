
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";

export default function Workspaces() {
  const [workspaces, setWorkspaces] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    const fetchWorkspaces = async () => {
      try {
        const response = await api.get("/workspaces", { params: { search: debouncedSearch || undefined } });

        if (active) {
          setWorkspaces(response.data.data.workspaces);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.error?.message ||
              "Could not load workspaces"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchWorkspaces();

    return () => {
      active = false;
    };
  }, [debouncedSearch, refreshKey]);

  const createWorkspace = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      await api.post("/workspaces", { name, description });
      setMessage("Workspace created successfully.");

      setName("");
      setDescription("");

      setRefreshKey((value) => value + 1);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          "Could not create workspace"
      );
    }
  };

  const deleteWorkspace = async (workspace) => {
    if (!window.confirm(`Delete workspace "${workspace.name}" and all of its projects, tasks and related records? This cannot be undone.`)) return;
    setError("");
    try {
      await api.delete(`/workspaces/${workspace.id}`);
      setWorkspaces((current) => current.filter((item) => item.id !== workspace.id));
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not delete workspace");
    }
  };

  return (
    <>
      <Navbar />
      <main className="container app-content-page workspaces-page">
        <div className="page-heading app-page-heading">
          <div>
            <p className="eyebrow">YOUR TEAM SPACES</p>
            <h1>Workspaces</h1>
            <p className="muted">A home for your projects, people and shared work.</p>
          </div>
          <span className="workspace-total">{workspaces.length} {workspaces.length === 1 ? "workspace" : "workspaces"}</span>
        </div>

        <section className="panel workspace-create-panel">
          <div className="section-heading">
            <div><p className="eyebrow">GET STARTED</p><h2>Create a workspace</h2></div>
          </div>
          <form className="inline-form" onSubmit={createWorkspace}>
            <label>
              Workspace name
              <input placeholder="e.g. Product team" value={name} onChange={(e) => setName(e.target.value)} minLength={2} required />
            </label>
            <label>
              Description <span className="optional-label">Optional</span>
              <input placeholder="What will your team work on?" value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <button type="submit">Create workspace</button>
          </form>
        </section>

        {error && <p className="error" role="alert">{error}</p>}
        {message && <p className="success" role="status">{message}</p>}

        <section className="workspace-list-section">
          <div className="section-heading workspace-list-toolbar">
            <div><p className="eyebrow">ALL SPACES</p><h2>Your workspaces</h2></div>
            <label className="search-field">
              <span className="sr-only">Search workspaces</span>
              <input type="search" placeholder="Search workspaces..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
          </div>
          {loading ? (
            <p className="loading">Loading workspaces...</p>
          ) : workspaces.length > 0 ? (
            <div className="grid">
              {workspaces.map((workspace) => {
                const role = workspace.memberships?.[0]?.role || "MEMBER";
                return (
                  <article className="workspace-list-card-shell" key={workspace.id}>
                  <Link className="workspace-card workspace-list-card" to={`/workspaces/${workspace.id}`}>
                    <div className="workspace-list-card-top">
                      <span className="workspace-avatar">{workspace.name?.trim()?.charAt(0)?.toUpperCase() || "W"}</span>
                      <span className={`role-badge ${role === "OWNER" ? "role-owner" : "role-member"}`}>{role === "OWNER" ? "Owner" : "Member"}</span>
                    </div>
                    <h3>{workspace.name}</h3>
                    <p>{workspace.description || "A shared space for your team and projects."}</p>
                    <div className="workspace-card-footer">
                      <span>{workspace._count?.projects || 0} projects</span>
                      <span>Open workspace <span aria-hidden="true">→</span></span>
                    </div>
                  </Link>
                  {role === "OWNER" && <button type="button" className="button-danger workspace-delete-button" onClick={() => deleteWorkspace(workspace)}>Delete workspace</button>}
                </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <h3>{search.trim() ? "No matching workspaces" : "No workspaces yet"}</h3>
              <p>{search.trim() ? "Try another workspace name." : "Create your first workspace to bring your team and projects together."}</p>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
