
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import PasswordRequirements from "../components/PasswordRequirements";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const passwordRules = [
    form.password.length >= 8,
    /[A-Z]/.test(form.password),
    /[a-z]/.test(form.password),
    /[0-9]/.test(form.password),
    /[^A-Za-z0-9]/.test(form.password),
  ];

  const isPasswordValid = passwordRules.every(Boolean);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!isPasswordValid) {
      setError("Please meet all password requirements.");
      return;
    }

    setLoading(true);

    try {
      const result = await register(form);

      setSuccess(
        result.emailSent
          ? "Account created successfully! A confirmation email has been sent. Please login."
          : "Account created successfully, but confirmation email could not be sent. Please login."
      );

      navigate("/login", {
        replace: true,
        state: {
          registrationMessage: result.emailSent
            ? "Account created successfully! Please check your email and login."
            : "Account created successfully! Email could not be sent. You can still login.",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Registration failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <form className="auth-card" onSubmit={handleSubmit}>
        <Link to="/register" className="auth-brand">
          <span className="brand-mark">T</span>
          <span>TeamFlow</span>
        </Link>

        <p className="eyebrow">A BETTER WAY TO WORK TOGETHER</p>
        <h1>Create your account</h1>
        <p className="auth-description">
          Bring your projects, tasks and team updates into one clear workspace.
        </p>

        {error && <p className="error">{error}</p>}
        {success && <p>{success}</p>}

        <div className="auth-field">
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            name="name"
            autoComplete="name"
            placeholder="Your name"
            value={form.name}
            onChange={handleChange}
            minLength={2}
            maxLength={100}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-email">Work email</label>
          <input
            id="register-email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={form.email}
            onChange={handleChange}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={form.password}
            onChange={handleChange}
            minLength={8}
            maxLength={100}
            required
            aria-describedby="password-requirements"
          />

          <div id="password-requirements">
            <PasswordRequirements password={form.password} />
          </div>
        </div>

        <button disabled={loading || !isPasswordValid}>
          {loading ? "Creating account..." : "Register"}
        </button>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>

        <p className="auth-legal">
          One workspace for clearer teamwork and focused progress.
        </p>
      </form>
    </main>
  );
}
