import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function WorkspaceMembers() {
  const { workspaceId } = useParams();
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [email, setEmail] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [workspaceName, setWorkspaceName] = useState("Workspace");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    setError("");
    try {
      const [workspaceRes, membersRes] = await Promise.all([
        api.get(`/workspaces/${workspaceId}`),
        api.get(`/workspaces/${workspaceId}/members`),
      ]);
      const current = membersRes.data.data.members.find((item) => item.userId === user?.id);
      const invitationsRes = current?.role === "OWNER" ? await api.get(`/workspaces/${workspaceId}/invitations`) : null;
      setWorkspaceName(workspaceRes.data.data.workspace.name);
      setMembers(membersRes.data.data.members);
      setInvitations(invitationsRes?.data.data.invitations || []);
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not load workspace members");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const [workspaceRes, membersRes] = await Promise.all([
          api.get(`/workspaces/${workspaceId}`),
          api.get(`/workspaces/${workspaceId}/members`),
        ]);
        const current = membersRes.data.data.members.find((item) => item.userId === user?.id);
        const invitationsRes = current?.role === "OWNER" ? await api.get(`/workspaces/${workspaceId}/invitations`) : null;
        if (active) {
          setWorkspaceName(workspaceRes.data.data.workspace.name);
          setMembers(membersRes.data.data.members);
          setInvitations(invitationsRes?.data.data.invitations || []);
        }
      } catch (err) {
        if (active) setError(err.response?.data?.error?.message || "Could not load workspace members");
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => { active = false; };
  }, [workspaceId, user?.id]);

  const invite = async (event) => {
    event.preventDefault();
    setBusy(true); setError(""); setMessage(""); setInviteToken("");
    try {
      const response = await api.post(`/workspaces/${workspaceId}/invitations`, { email });
      setInviteToken(response.data.data.invitationToken || "");
      setEmail(""); setMessage("Invitation created. Use the development token below to test acceptance.");
      await load();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not create invitation");
    } finally { setBusy(false); }
  };

  const removeMember = async (member) => {
    if (!window.confirm(`Remove ${member.user.name} from this workspace?`)) return;
    setBusy(true); setError("");
    try {
      await api.delete(`/workspaces/${workspaceId}/members/${member.userId}`);
      setMessage("Member removed. Workspace access has been revoked.");
      await load();
    } catch (err) { setError(err.response?.data?.error?.message || "Could not remove member"); }
    finally { setBusy(false); }
  };

  const transferOwnership = async (member) => {
    if (!window.confirm(`Transfer workspace ownership to ${member.user.name}? You will become a regular member.`)) return;
    setBusy(true); setError("");
    try {
      await api.patch(`/workspaces/${workspaceId}/members/${member.userId}/role`, { role: "OWNER" });
      setMessage("Workspace ownership transferred successfully.");
      await load();
    } catch (err) { setError(err.response?.data?.error?.message || "Could not transfer ownership"); }
    finally { setBusy(false); }
  };

  const resendInvitation = async (invitationId) => {
    setBusy(true); setError(""); setInviteToken("");
    try {
      const response = await api.post(`/workspaces/${workspaceId}/invitations/${invitationId}/resend`);
      setInviteToken(response.data.data.invitationToken || "");
      setMessage("Invitation resent with a new seven-day expiry.");
      await load();
    } catch (err) { setError(err.response?.data?.error?.message || "Could not resend invitation"); }
    finally { setBusy(false); }
  };

  const revokeInvitation = async (invitationId) => {
    setBusy(true); setError("");
    try { await api.delete(`/workspaces/${workspaceId}/invitations/${invitationId}`); setMessage("Invitation revoked."); await load(); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not revoke invitation"); }
    finally { setBusy(false); }
  };

  if (loading) return <><Navbar /><main className="container"><p>Loading members...</p></main></>;
  const currentMember = members.find((member) => member.userId === user?.id);
  const isOwner = currentMember?.role === "OWNER";

  return <><Navbar /><main className="container">
    <div className="page-heading"><div><Link to={`/workspaces/${workspaceId}`}>← Back to workspace</Link><h1>{workspaceName} · Members</h1><p>Manage workspace access and invitations.</p></div></div>
    {error && <p className="error" role="alert">{error}</p>}{message && <p className="success" role="status">{message}</p>}
    {isOwner && <section className="panel"><h2>Invite a member</h2><form className="inline-form" onSubmit={invite}><input type="email" required maxLength={254} placeholder="member@example.com" value={email} onChange={(e) => setEmail(e.target.value)} /><button disabled={busy}>Send invitation</button></form>
      {inviteToken && <div className="token-panel"><strong>Development invitation token</strong><code>{inviteToken}</code><small>Share this only in your local development environment. Production email delivery requires configured email credentials.</small></div>}
    </section>}
    <section className="panel"><h2>Workspace members ({members.length})</h2>{members.length === 0 ? <p>No members found.</p> : <div className="table-wrap"><table><thead><tr><th>Member</th><th>Email</th><th>Role</th><th>Actions</th></tr></thead><tbody>{members.map((member) => <tr key={member.id}><td>{member.user.name}{member.userId === user?.id ? " (You)" : ""}</td><td>{member.user.email}</td><td><span className="status-pill">{member.role}</span></td><td>{isOwner && member.role !== "OWNER" && <div className="action-row"><button className="button-secondary" disabled={busy} onClick={() => transferOwnership(member)}>Make owner</button><button className="button-danger" disabled={busy} onClick={() => removeMember(member)}>Remove</button></div>}</td></tr>)}</tbody></table></div>}</section>
    {isOwner && <section className="panel"><h2>Invitations ({invitations.length})</h2>{invitations.length === 0 ? <p>No invitations yet.</p> : <div className="table-wrap"><table><thead><tr><th>Email</th><th>Status</th><th>Expires</th><th>Action</th></tr></thead><tbody>{invitations.map((item) => <tr key={item.id}><td>{item.email}</td><td>{item.status}</td><td>{new Date(item.expiresAt).toLocaleString()}</td><td>{item.status === "PENDING" && <div className="action-row"><button className="button-secondary" disabled={busy} onClick={() => resendInvitation(item.id)}>Resend</button><button className="button-danger" disabled={busy} onClick={() => revokeInvitation(item.id)}>Revoke</button></div>}</td></tr>)}</tbody></table></div>}</section>}
  </main></>;
}
