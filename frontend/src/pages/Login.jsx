
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const registrationMessage = location.state?.registrationMessage;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login({ email, password });

      navigate(location.state?.from || "/dashboard", {
        replace: true,
      });
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Login failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <form className="auth-card" onSubmit={handleSubmit}>
        <Link to="/login" className="auth-brand"><span className="brand-mark">T</span><span>TeamFlow</span></Link>
        <p className="eyebrow">YOUR WORKSPACE, IN SYNC</p>
        <h1>Welcome back</h1>
        <p className="auth-description">Sign in to pick up where your team left off.</p>

        {registrationMessage && (
          <p className="success">{registrationMessage}</p>
        )}

        {error && <p className="error">{error}</p>}

        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <input id="login-email" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>

        <div className="auth-field">
          <div className="password-label-row"><label htmlFor="login-password">Password</label><Link to="/forgot-password">Forgot password?</Link></div>
          <input id="login-password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="auth-footer">
          New to TeamFlow?{" "}
          <Link to="/register" state={{ from: location.state?.from }}>Create an account</Link>
        </p>
        <p className="auth-legal">By continuing, you agree to use TeamFlow responsibly with your workspace.</p>
      </form>
    </main>
  );
}
