
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";

export default function Workspaces() {
  const [workspaces, setWorkspaces] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const filteredWorkspaces = workspaces.filter((workspace) => ((workspace.name || "") + " " + (workspace.description || "")).toLowerCase().includes(search.trim().toLowerCase()));

  useEffect(() => {
    let active = true;

    const fetchWorkspaces = async () => {
      try {
        const response = await api.get("/workspaces");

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
  }, []);

  const createWorkspace = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await api.post("/workspaces", { name, description });

      setName("");
      setDescription("");

      const response = await api.get("/workspaces");
      setWorkspaces(response.data.data.workspaces);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          "Could not create workspace"
      );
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

        <section className="workspace-list-section">
          <div className="section-heading">
            <div><p className="eyebrow">ALL SPACES</p><h2>Your workspaces</h2></div>
            <label className="workspace-search"><span className="sr-only">Search workspaces</span><input type="search" placeholder="Search workspaces..." value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          </div>
          {loading ? (
            <p className="loading">Loading workspaces...</p>
          ) : filteredWorkspaces.length > 0 ? (
            <div className="grid">
              {filteredWorkspaces.map((workspace) => {
                const role = workspace.memberships?.[0]?.role || "MEMBER";
                return (
                  <Link className="workspace-card workspace-list-card" to={`/workspaces/${workspace.id}`} key={workspace.id}>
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
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <h3>No workspaces yet</h3>
              <p>Create your first workspace to bring your team and projects together.</p>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
