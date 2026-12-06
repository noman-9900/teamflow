import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
export default function AcceptInvitation() {
  const [params] = useSearchParams(); const token = params.get("token");
  const [state, setState] = useState({ loading: true, error: "", success: false });
  useEffect(() => { let active = true; const accept = async () => { if (!token) { if (active) setState({ loading: false, error: "Invitation token is missing.", success: false }); return; } try { await api.post("/invitations/accept", { token }); if (active) setState({ loading: false, error: "", success: true }); } catch (err) { if (active) setState({ loading: false, error: err.response?.data?.error?.message || "Could not accept invitation.", success: false }); } }; accept(); return () => { active = false; }; }, [token]);
  return <><Navbar /><main className="container"><section className="panel"><h1>Accept workspace invitation</h1>{state.loading ? <p>Processing invitation...</p> : state.success ? <><p className="success">You have joined the workspace successfully.</p><Link className="primary-link" to="/workspaces">Go to workspaces</Link></> : <><p className="error">{state.error}</p>{state.error.toLowerCase().includes("verify your email") && <p><Link to="/dashboard">Go to dashboard to verify your email</Link>, then reopen the original invitation link.</p>}<Link to="/workspaces">Back to workspaces</Link></>}</section></main></>;
}
