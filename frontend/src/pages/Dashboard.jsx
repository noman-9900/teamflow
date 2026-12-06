import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState([]);
  const [projectProgress, setProjectProgress] = useState([]);
  const [workspacesLoading, setWorkspacesLoading] = useState(true);
  const [workspaceError, setWorkspaceError] = useState("");
  const [profileName, setProfileName] = useState(user?.name || "");
  const [accountPassword, setAccountPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const [verificationUrl, setVerificationUrl] = useState("");
  const [verificationMessage, setVerificationMessage] = useState("");
  const [verificationError, setVerificationError] = useState("");

  useEffect(() => {
    let active = true;
    const loadWorkspaces = async () => {
      try {
        const response = await api.get("/workspaces");
        const availableWorkspaces = response.data.data.workspaces || [];
        if (active) setWorkspaces(availableWorkspaces);
        const progressGroups = await Promise.all(availableWorkspaces.map(async (workspace) => {
          const progressResponse = await api.get(`/workspaces/${workspace.id}/projects/progress`);
          return progressResponse.data.data.projects || [];
        }));
        if (active) setProjectProgress(progressGroups.flat());
      } catch (err) {
        if (active) setWorkspaceError(err.response?.data?.error?.message || "Could not load your workspaces.");
      } finally {
        if (active) setWorkspacesLoading(false);
      }
    };
    loadWorkspaces();
    return () => { active = false; };
  }, []);

  const projectCount = workspaces.reduce((total, workspace) => total + (workspace._count?.projects || 0), 0);
  const ownedWorkspaceCount = workspaces.filter((workspace) => workspace.memberships?.some((item) => item.role === "OWNER")).length;
  const totalTasks = projectProgress.reduce((total, project) => total + project.totalTasks, 0);
  const completedTasks = projectProgress.reduce((total, project) => total + project.completedTasks, 0);

  const updateProfile = async (event) => {
    event.preventDefault();
    setProfileBusy(true); setProfileError(""); setProfileMessage("");
    try {
      await api.patch("/users/me", { name: profileName.trim() });
      setProfileMessage("Profile updated successfully.");
      window.location.reload();
    } catch (err) {
      setProfileError(err.response?.data?.error?.message || "Could not update profile.");
    } finally {
      setProfileBusy(false);
    }
  };

  const deleteAccount = async (event) => {
    event.preventDefault();
    if (!window.confirm("Permanently delete your account? Historical records will be anonymized and owned workspaces must have another eligible member.")) return;
    setProfileBusy(true); setProfileError("");
    try {
      await api.delete("/users/me", { data: { password: accountPassword } });
      try { await logout(); } catch { /* Account deletion already revoked this session. */ }
      navigate("/login", { replace: true });
    } catch (err) {
      setProfileError(err.response?.data?.error?.message || "Could not delete account.");
    } finally {
      setProfileBusy(false);
    }
  };

  const requestVerification = async () => {
    setVerificationError(""); setVerificationMessage(""); setVerificationUrl("");
    try {
      const response = await api.post("/auth/email-verification/request");
      setVerificationUrl(response.data.data.verificationUrl || "");
      setVerificationMessage("Verification instructions requested. Check your email, or use the local development link below.");
    } catch (err) {
      setVerificationError(err.response?.data?.error?.message || "Could not request verification.");
    }
  };

  return (
    <>
      <Navbar />
      <main className="container dashboard-page">
        <section className="dashboard-hero">
          <div>
            <p className="eyebrow">WORKSPACE OVERVIEW</p>
            <h1>Good to see you, {user?.name?.split(" ")[0] || "there"}.</h1>
            <p className="muted">Your teams, projects and work — all in one place.</p>
          </div>
          <Link className="primary-link" to="/workspaces">Open workspaces <span aria-hidden="true">→</span></Link>
        </section>

        <section className="dashboard-stats" aria-label="Workspace summary">
          <article className="stat-card">
            <span className="stat-icon">▦</span>
            <div><p>Workspaces</p><strong>{workspacesLoading ? "—" : workspaces.length}</strong></div>
          </article>
          <article className="stat-card">
            <span className="stat-icon stat-icon-purple">▣</span>
            <div><p>Projects</p><strong>{workspacesLoading ? "—" : projectCount}</strong></div>
          </article>
          <article className="stat-card">
            <span className="stat-icon stat-icon-orange">✓</span>
            <div><p>Completed tasks</p><strong>{workspacesLoading ? "—" : `${completedTasks} / ${totalTasks}`}</strong></div>
          </article>
          <article className="stat-card">
            <span className="stat-icon stat-icon-green">♙</span>
            <div><p>Owned workspaces</p><strong>{workspacesLoading ? "—" : ownedWorkspaceCount}</strong></div>
          </article>
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <div><p className="eyebrow">YOUR WORK</p><h2>Recent workspaces</h2></div>
            <Link to="/workspaces">View all</Link>
          </div>
          {workspaceError && <p className="error" role="alert">{workspaceError}</p>}
          {workspacesLoading ? <p className="muted">Loading your workspaces...</p> : workspaces.length === 0 ? (
            <div className="empty-state dashboard-empty">
              <h3>Your workspace starts here</h3>
              <p>Create a workspace to bring your projects and team together.</p>
              <Link className="primary-link" to="/workspaces">Create a workspace</Link>
            </div>
          ) : (
            <div className="dashboard-workspace-grid">
              {workspaces.slice(0, 4).map((workspace) => {
                const role = workspace.memberships?.[0]?.role || "MEMBER";
                return (
                  <Link className="dashboard-workspace-card" to={`/workspaces/${workspace.id}`} key={workspace.id}>
                    <div className="workspace-card-top"><span className="workspace-avatar">{workspace.name?.trim()?.charAt(0)?.toUpperCase() || "W"}</span><span className={`role-badge ${role === "OWNER" ? "role-owner" : "role-member"}`}>{role === "OWNER" ? "Owner" : "Member"}</span></div>
                    <h3>{workspace.name}</h3>
                    <p>{workspace.description || "No workspace description yet."}</p>
                    <div className="workspace-card-footer"><span>{workspace._count?.projects || 0} projects</span><span>Open workspace →</span></div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="dashboard-section">
          <div className="section-heading"><div><p className="eyebrow">DELIVERY</p><h2>Project progress</h2></div></div>
          {workspacesLoading ? <p className="muted">Calculating project progress...</p> : projectProgress.length === 0 ? (
            <div className="panel"><p className="muted">Project progress will appear here when your workspaces contain projects.</p></div>
          ) : (
            <div className="project-progress-grid">
              {projectProgress.slice(0, 6).map((project) => (
                <article className="project-progress-card" key={project.id}>
                  <div className="project-progress-heading"><strong>{project.name}</strong><span>{project.progressPercent}%</span></div>
                  <div className="progress-track" role="progressbar" aria-label={`${project.name} completion`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={project.progressPercent}><span style={{ width: `${project.progressPercent}%` }} /></div>
                  <p>{project.completedTasks} of {project.totalTasks} tasks completed · {project.status === "COMPLETED" ? "Project completed" : "Active project"}</p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="dashboard-section account-section">
          <div className="section-heading"><div><p className="eyebrow">PERSONAL SETTINGS</p><h2>Account</h2></div></div>
          {profileError && <p className="error" role="alert">{profileError}</p>}
          {profileMessage && <p className="success" role="status">{profileMessage}</p>}
          <section className="panel">
            <h3>Profile details</h3>
            <p className="muted">{user?.email}</p>
            <form className="profile-form" onSubmit={updateProfile}>
              <label>Display name<input value={profileName} minLength={2} maxLength={80} required onChange={(event) => setProfileName(event.target.value)} /></label>
              <button disabled={profileBusy || profileName.trim() === user?.name}>Save profile</button>
            </form>
          </section>
          {!user?.emailVerifiedAt && (
            <section className="panel verification-panel">
              <h3>Email verification</h3>
              <p className="muted">Verify your email before accepting workspace invitations.</p>
              <button type="button" onClick={requestVerification}>Request verification link</button>
              {verificationMessage && <p className="success" role="status">{verificationMessage}</p>}
              {verificationError && <p className="error" role="alert">{verificationError}</p>}
              {verificationUrl && <p><a href={verificationUrl}>Open local verification link</a></p>}
            </section>
          )}
          <section className="panel danger-zone">
            <h3>Delete account</h3>
            <p>This permanently removes your credentials and anonymizes historical references. Transfer workspace ownership before deleting an account that owns a workspace without another eligible member.</p>
            <form onSubmit={deleteAccount}>
              <label>Confirm password<input type="password" autoComplete="current-password" required value={accountPassword} onChange={(event) => setAccountPassword(event.target.value)} /></label>
              <button className="button-danger" disabled={profileBusy}>Delete my account</button>
            </form>
          </section>
        </section>
      </main>
    </>
  );
}
