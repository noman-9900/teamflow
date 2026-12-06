import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMessage(data.message || "If an account exists, reset instructions have been sent.");
    } catch (err) {
      setError(err.response?.data?.error?.message || "Unable to request password reset.");
    } finally {
      setLoading(false);
    }
  };

  return <main className="auth-shell"><form className="auth-card" onSubmit={submit}>
    <Link to="/login" className="auth-brand"><span className="brand-mark">T</span><span>TeamFlow</span></Link>
    <p className="eyebrow">ACCOUNT RECOVERY</p>
    <h1>Reset your password</h1><p className="auth-description">Enter the email address linked to your account. We will send instructions if the account exists.</p>
    {message && <p className="success" role="status">{message}</p>}{error && <p className="error" role="alert">{error}</p>}
    <div className="auth-field"><label htmlFor="reset-email">Email address</label><input id="reset-email" type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required /></div>
    <button disabled={loading}>{loading ? "Sending..." : "Send reset link"}</button>
    <p className="auth-footer"><Link to="/login">Back to sign in</Link></p>
  </form></main>;
}
