import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";

export default function MyProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadProjects = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await api.get("/workspaces");
        const workspaces = response.data.data.workspaces || [];
        const groups = await Promise.all(workspaces.map(async (workspace) => {
          const projectResponse = await api.get(`/workspaces/${workspace.id}/projects`, {
            params: { page: 1, limit: 100, isArchived: false },
          });
          return (projectResponse.data.data.projects || []).map((project) => ({ ...project, workspace }));
        }));
        if (active) setProjects(groups.flat());
      } catch (err) {
        if (active) setError(err.response?.data?.error?.message || "Could not load your projects.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProjects();
    return () => { active = false; };
  }, []);

  return (
    <>
      <Navbar />
      <main className="container app-content-page my-projects-page">
        <div className="page-heading app-page-heading">
          <div>
            <p className="eyebrow">YOUR WORK</p>
            <h1>My Projects</h1>
            <p className="muted">Projects across all workspaces you belong to.</p>
          </div>
          <span className="workspace-total">{projects.length} {projects.length === 1 ? "project" : "projects"}</span>
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        {loading ? <p className="loading">Loading your projects...</p> : projects.length === 0 ? (
          <div className="empty-state dashboard-empty">
            <h3>No projects yet</h3>
            <p>Projects from your workspaces will appear here when they are created.</p>
            <Link className="primary-link" to="/workspaces">Browse my workspaces</Link>
          </div>
        ) : (
          <div className="my-project-grid">
            {projects.map((project) => (
              <Link className="my-project-card" key={project.id} to={`/workspaces/${project.workspace.id}/projects/${project.id}/tasks`}>
                <div className="my-project-card-top">
                  <span className="project-card-mark"><FolderMark /></span>
                  <span className={`project-status-pill ${project.status === "COMPLETED" ? "is-completed" : ""}`}>{project.status === "COMPLETED" ? "Completed" : "Active"}</span>
                </div>
                <h2>{project.name}</h2>
                <p>{project.description || "No project description yet."}</p>
                <div className="my-project-card-footer">
                  <span>{project.workspace.name}</span>
                  <span>Open project <span aria-hidden="true">→</span></span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  );
}

function FolderMark() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6H10l2 2h7.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" /><path d="M3 10h18" /></svg>;
}
