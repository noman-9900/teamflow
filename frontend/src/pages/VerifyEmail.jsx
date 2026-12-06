import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const { refreshUser } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", success: false });

  useEffect(() => {
    let active = true;
    const verify = async () => {
      if (!token) {
        if (active) setState({ loading: false, error: "Verification token is missing.", success: false });
        return;
      }
      try {
        await api.post("/auth/email-verification/verify", { token });
        try { await refreshUser(); } catch { /* Verification succeeded; user can sign in again if needed. */ }
        if (active) setState({ loading: false, error: "", success: true });
      } catch (err) {
        if (active) setState({ loading: false, error: err.response?.data?.error?.message || "Email verification failed.", success: false });
      }
    };
    verify();
    return () => { active = false; };
  }, [token, refreshUser]);

  return <><Navbar /><main className="container"><section className="panel"><h1>Email verification</h1>{state.loading ? <p>Verifying your email...</p> : state.success ? <><p className="success">Your email has been verified. You can now accept workspace invitations.</p><Link className="primary-link" to="/dashboard">Continue to TeamFlow</Link></> : <><p className="error">{state.error}</p><Link to="/dashboard">Back to dashboard</Link></>}</section></main></>;
}
