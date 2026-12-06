import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function ProjectPermissions() {
  const { workspaceId, projectId } = useParams();
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [targetUserId, setTargetUserId] = useState("");
  const [canCreateTasks, setCanCreateTasks] = useState(false);
  const [canAssignTasks, setCanAssignTasks] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    const [memberRes, permissionRes] = await Promise.all([
      api.get(`/workspaces/${workspaceId}/members`),
      api.get(`/workspaces/${workspaceId}/projects/${projectId}/permissions`),
    ]);
    const list = memberRes.data.data.members;
    setMembers(list);
    setIsOwner(list.some((item) => item.userId === user?.id && item.role === "OWNER"));
    setPermissions(permissionRes.data.data.permissions);
  };
  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const [memberRes, permissionRes] = await Promise.all([
          api.get(`/workspaces/${workspaceId}/members`),
          api.get(`/workspaces/${workspaceId}/projects/${projectId}/permissions`),
        ]);
        if (active) {
          const list = memberRes.data.data.members;
          setMembers(list);
          setIsOwner(list.some((item) => item.userId === user?.id && item.role === "OWNER"));
          setPermissions(permissionRes.data.data.permissions);
        }
      } catch (err) { if (active) setError(err.response?.data?.error?.message || "Could not load project permissions"); }
      finally { if (active) setLoading(false); }
    };
    fetchData(); return () => { active = false; };
  }, [workspaceId, projectId, user?.id]);

  const savePermission = async (event) => {
    event.preventDefault(); if (!targetUserId) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await api.post(`/workspaces/${workspaceId}/projects/${projectId}/permissions`, { userId: targetUserId, canCreateTasks, canAssignTasks });
      setMessage("Project permissions saved."); setTargetUserId(""); setCanCreateTasks(false); setCanAssignTasks(false); await load();
    } catch (err) { setError(err.response?.data?.error?.message || "Could not save permissions"); }
    finally { setBusy(false); }
  };
  const updatePermission = async (item, field, value) => {
    setBusy(true); setError("");
    try { await api.patch(`/workspaces/${workspaceId}/projects/${projectId}/permissions/${item.userId}`, { [field]: value }); setMessage("Permission updated."); await load(); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not update permission"); }
    finally { setBusy(false); }
  };
  const revoke = async (item) => {
    if (!window.confirm(`Revoke project permissions for ${item.user.name}?`)) return;
    setBusy(true); setError("");
    try { await api.delete(`/workspaces/${workspaceId}/projects/${projectId}/permissions/${item.userId}`); setMessage("Project permissions revoked."); await load(); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not revoke permissions"); }
    finally { setBusy(false); }
  };

  if (loading) return <><Navbar /><main className="container">Loading permissions...</main></>;
  return <><Navbar /><main className="container"><Link to={`/workspaces/${workspaceId}`}>← Back to workspace</Link><h1>Project permissions</h1><p className="muted">Grant workspace members specific project capabilities.</p>{error && <p className="error" role="alert">{error}</p>}{message && <p className="success" role="status">{message}</p>}
    {!isOwner ? <p className="error">Only the workspace owner can change project permissions.</p> : <>
      <section className="panel"><h2>Grant permissions</h2><form onSubmit={savePermission} className="task-form"><label>Workspace member<select required value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)}><option value="">Select member</option>{members.filter((m) => m.role !== "OWNER").map((m) => <option key={m.userId} value={m.userId}>{m.user.name} — {m.user.email}</option>)}</select></label><label className="checkbox-label"><input type="checkbox" checked={canCreateTasks} onChange={(e) => setCanCreateTasks(e.target.checked)} /> Can create tasks</label><label className="checkbox-label"><input type="checkbox" checked={canAssignTasks} onChange={(e) => setCanAssignTasks(e.target.checked)} /> Can assign tasks</label><button disabled={busy || !targetUserId}>Save permissions</button></form></section>
      <section className="panel"><h2>Current permissions</h2>{permissions.length === 0 ? <p>No project-specific permissions have been granted.</p> : <div className="table-wrap"><table><thead><tr><th>Member</th><th>Create tasks</th><th>Assign tasks</th><th>Action</th></tr></thead><tbody>{permissions.map((item) => <tr key={item.id}><td>{item.user.name}</td><td><input type="checkbox" checked={item.canCreateTasks} disabled={busy} onChange={(e) => updatePermission(item, "canCreateTasks", e.target.checked)} /></td><td><input type="checkbox" checked={item.canAssignTasks} disabled={busy} onChange={(e) => updatePermission(item, "canAssignTasks", e.target.checked)} /></td><td><button className="button-danger" disabled={busy} onClick={() => revoke(item)}>Revoke</button></td></tr>)}</tbody></table></div>}</section>
    </>}
  </main></>;
}
