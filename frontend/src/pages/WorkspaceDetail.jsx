
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function WorkspaceDetail() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [workspace, setWorkspace] = useState(null);
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [managerUserId, setManagerUserId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");
  const [debouncedProjectSearch, setDebouncedProjectSearch] = useState("");
  const currentMembership = workspace?.memberships?.find((item) => item.userId === user?.id);
  const isOwner = currentMembership?.role === "OWNER";

  const loadData = async () => {
    try {
      const [workspaceResponse, projectResponse] = await Promise.all([
        api.get(`/workspaces/${workspaceId}`),
        api.get(`/workspaces/${workspaceId}/projects`, { params: { isArchived: showArchived, search: debouncedProjectSearch || undefined, limit: 100 } }),
      ]);

      setWorkspace(workspaceResponse.data.data.workspace);
      setProjects(projectResponse.data.data.projects);
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Could not load workspace"
      );
    } finally {
      setLoading(false);
    }
  };

  
useEffect(() => {
  let active = true;

  const fetchWorkspaceData = async () => {
    try {
      const [workspaceResponse, projectResponse] = await Promise.all([
        api.get(`/workspaces/${workspaceId}`),
        api.get(`/workspaces/${workspaceId}/projects`, { params: { isArchived: showArchived, search: debouncedProjectSearch || undefined, limit: 100 } }),
      ]);

      if (active) {
        setWorkspace(workspaceResponse.data.data.workspace);
        setProjects(projectResponse.data.data.projects);
      }
    } catch (err) {
      if (active) {
        setError(
          err.response?.data?.error?.message ||
            "Could not load workspace"
        );
      }
    } finally {
      if (active) {
        setLoading(false);
      }
    }
  };

  fetchWorkspaceData();

  return () => {
    active = false;
  };
}, [workspaceId, showArchived, debouncedProjectSearch]);


  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedProjectSearch(projectSearch.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [projectSearch]);

  const createProject = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      await api.post(`/workspaces/${workspaceId}/projects`, {
        name,
        description,
      });

      setName("");
      setDescription("");
      setMessage("Project created successfully!");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Could not create project"
      );
    }
  };

  const updateProject = async (project) => {
    const nextName = window.prompt("Enter project name:", project.name);

    if (!nextName || nextName.trim().length < 2) return;

    try {
      await api.patch(
        `/workspaces/${workspaceId}/projects/${project.id}`,
        { name: nextName.trim() }
      );

      setMessage("Project updated successfully!");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Could not update project"
      );
    }
  };

  const assignManager = async (projectId) => {
    if (!managerUserId.trim()) {
      setError("Please enter manager user ID");
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.post(
        `/workspaces/${workspaceId}/projects/${projectId}/managers`,
        { userId: managerUserId.trim() }
      );

      setMessage("Manager assigned successfully!");
      setManagerUserId("");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Could not assign manager"
      );
    }
  };

  const removeManager = async (projectId) => {
    if (!managerUserId.trim()) {
      setError("Please enter manager user ID");
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.delete(
        `/workspaces/${workspaceId}/projects/${projectId}/managers/${managerUserId.trim()}`
      );

      setMessage("Manager removed successfully!");
      setManagerUserId("");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Could not remove manager"
      );
    }
  };

  const deleteCurrentWorkspace = async () => {
    if (!isOwner) return;
    const confirmed = window.confirm(
      `Permanently delete workspace "${workspace?.name}" and all its projects, tasks, comments and attachments? This cannot be undone.`
    );
    if (!confirmed) return;
    setError("");
    try {
      await api.delete(`/workspaces/${workspaceId}`);
      navigate("/workspaces", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not delete workspace");
    }
  };

  const changeProjectLifecycle = async (project, action) => {
    if (action === "delete" && !window.confirm(`Delete project "${project.name}"? TeamFlow will archive it so it can be restored later.`)) return;
    setError(""); setMessage("");
    try {
      if (action === "delete") {
        await api.delete(`/workspaces/${workspaceId}/projects/${project.id}`);
      } else {
        await api.patch(`/workspaces/${workspaceId}/projects/${project.id}/${action}`);
      }
      setMessage(action === "delete" ? "Project deleted and moved to archived projects." : `Project ${action} operation completed successfully.`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error?.message || `Could not ${action} project`);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="container app-content-page"><p className="loading">Loading workspace...</p></main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="container app-content-page workspace-detail-page">
        {error && <p className="error" role="alert">{error}</p>}
        {message && <p className="success" role="status">{message}</p>}

        {workspace && (
          <>
            <div className="workspace-title-row">
              <div>
                <p className="eyebrow">WORKSPACE</p>
                <h1>{workspace.name}</h1>
                <p>{workspace.description || "Your shared space for projects and team collaboration."}</p>
              </div>
              <div className="workspace-heading-actions">
                <span className={`role-badge ${isOwner ? "role-owner" : "role-member"}`}>{isOwner ? "Workspace owner" : "Workspace member"}</span>
                {isOwner && <button type="button" className="button-danger" onClick={deleteCurrentWorkspace}>Delete workspace</button>}
              </div>
            </div>

            <div className="workspace-quick-links">
              <Link to={`/workspaces/${workspaceId}/members`}><span>Team members</span><small>Manage people and invitations</small></Link>
              <Link to={`/workspaces/${workspaceId}/activity`}><span>Activity feed</span><small>See recent workspace changes</small></Link>
            </div>

            <div className="section-heading workspace-project-heading">
              <div><p className="eyebrow">DELIVERY</p><h2>Projects</h2></div>
              <button type="button" className="button-secondary" onClick={() => setShowArchived((value) => !value)}>
                {showArchived ? "View active projects" : "View archived projects"}
              </button>
            </div>

            {isOwner && !showArchived && (
              <section className="panel workspace-create-panel">
                <div className="section-heading"><div><p className="eyebrow">NEW PROJECT</p><h2>Create a project</h2></div></div>
                <form className="inline-form" onSubmit={createProject}>
                  <label>
                    Project name
                    <input placeholder="e.g. Website redesign" value={name} onChange={(e) => setName(e.target.value)} minLength={2} required />
                  </label>
                  <label>
                    Description <span className="optional-label">Optional</span>
                    <input placeholder="What does this project aim to achieve?" value={description} onChange={(e) => setDescription(e.target.value)} />
                  </label>
                  <button type="submit">Create project</button>
                </form>
              </section>
            )}

            {isOwner && !showArchived && (
              <section className="panel manager-assignment-panel">
                <div>
                  <p className="eyebrow">PROJECT LEADERSHIP</p>
                  <h2>Manager assignment</h2>
                  <p className="muted">Choose a workspace member, then assign or remove them as a project manager from a project card.</p>
                </div>
                <label>
                  Workspace member
                  <select value={managerUserId} onChange={(e) => setManagerUserId(e.target.value)}>
                    <option value="">Select a member</option>
                    {workspace.memberships?.filter((item) => item.role !== "OWNER").map((item) => (
                      <option key={item.userId} value={item.userId}>{item.user?.name} — {item.user?.email}</option>
                    ))}
                  </select>
                </label>
              </section>
            )}

            <label className="search-field project-search-field">
              <span className="sr-only">Search projects</span>
              <input type="search" placeholder="Search projects..." value={projectSearch} onChange={(e) => setProjectSearch(e.target.value)} />
            </label>
            {projects.length > 0 ? (
              <div className="grid project-card-grid">
                {projects.map((project) => (
                  <article className="workspace-card project-overview-card" key={project.id}>
                    <div className="project-card-top">
                      <span className="project-card-mark">P</span>
                      <span className={`status-pill ${project.isArchived ? "project-status-archived" : project.status === "COMPLETED" ? "project-status-completed" : "project-status-active"}`}>
                        {project.isArchived ? "Archived" : project.status === "COMPLETED" ? "Completed" : "Active"}
                      </span>
                    </div>
                    <h3>{project.name}</h3>
                    <p>{project.description || "No project description has been added."}</p>
                    {project.managers?.length > 0 && (
                      <div className="project-role-row">
                        <span className="project-meta-label">Project managers</span>
                        {project.managers.map((manager) => <span className="manager-chip" key={manager.userId}>{manager.user?.name || "Member"}</span>)}
                      </div>
                    )}
                    <div className="project-card-links">
                      {!project.isArchived && <Link to={`/workspaces/${workspaceId}/projects/${project.id}/tasks`}>Open task board <span aria-hidden="true">→</span></Link>}
                      {isOwner && !project.isArchived && <Link to={`/workspaces/${workspaceId}/projects/${project.id}/permissions`}>Member permissions</Link>}
                    </div>
                    {(isOwner || project.managers?.some((manager) => manager.userId === user?.id)) && (
                      <div className="project-card-actions">
                        {!project.isArchived && <button type="button" className="button-secondary" onClick={() => updateProject(project)}>Edit</button>}
                        {isOwner && !project.isArchived && (
                          <>
                            <button type="button" className="button-secondary" disabled={!managerUserId} onClick={() => assignManager(project.id)}>Assign manager</button>
                            <button type="button" className="button-secondary" disabled={!managerUserId} onClick={() => removeManager(project.id)}>Remove manager</button>
                          </>
                        )}
                        {!project.isArchived && project.status === "ACTIVE" && <button type="button" className="button-secondary" onClick={() => changeProjectLifecycle(project, "complete")}>Complete</button>}
                        {!project.isArchived && (isOwner
                          ? <button type="button" className="button-danger" onClick={() => changeProjectLifecycle(project, "delete")}>Delete project</button>
                          : <button type="button" className="button-danger" onClick={() => changeProjectLifecycle(project, "archive")}>Archive</button>)}
                        {project.isArchived && <button type="button" onClick={() => changeProjectLifecycle(project, "restore")}>Restore project</button>}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <h3>{projectSearch.trim() ? "No matching projects" : showArchived ? "No archived projects" : "No projects yet"}</h3>
                <p>{projectSearch.trim() ? "Try another project name." : showArchived ? "Archived projects will appear here." : "Create a project to start organizing tasks and milestones."}</p>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
