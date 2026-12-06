
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../api/axios";
import PasswordRequirements from "../components/PasswordRequirements";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const passwordRules = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];

  const isPasswordValid = passwordRules.every(Boolean);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (!isPasswordValid) {
      setError("Please meet all password requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await api.post("/auth/reset-password", {
        token,
        password,
      });

      navigate("/login", {
        replace: true,
        state: {
          registrationMessage:
            "Password updated successfully. Please log in.",
        },
      });
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          "This reset link is invalid or expired."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-shell">
      <form className="auth-card" onSubmit={submit}>
        <Link to="/login" className="auth-brand">
          <span className="brand-mark">T</span>
          <span>TeamFlow</span>
        </Link>

        <p className="eyebrow">ACCOUNT SECURITY</p>

        <h1>Choose a new password</h1>

        <p className="auth-description">
          Create a new password to secure your TeamFlow account.
        </p>

        {!token && (
          <p className="error">
            Reset token is missing. Request a new link.
          </p>
        )}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <div className="auth-field">
          <label htmlFor="new-password">
            New password
          </label>

          <input
            id="new-password"
            type="password"
            minLength={8}
            maxLength={100}
            autoComplete="new-password"
            placeholder="Create a strong password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby="reset-password-requirements"
            required
          />

          <div id="reset-password-requirements">
            <PasswordRequirements password={password} />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="confirm-password">
            Confirm password
          </label>

          <input
            id="confirm-password"
            type="password"
            minLength={8}
            maxLength={100}
            autoComplete="new-password"
            placeholder="Enter your new password again"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          {confirmPassword && (
            <small
              className={
                password === confirmPassword
                  ? "password-match"
                  : "password-mismatch"
              }
            >
              {password === confirmPassword
                ? "✓ Passwords match"
                : "Passwords do not match"}
            </small>
          )}
        </div>

        <button
          type="submit"
          disabled={
            loading ||
            !token ||
            !isPasswordValid ||
            password !== confirmPassword
          }
        >
          {loading ? "Updating..." : "Update password"}
        </button>

        <p className="auth-footer">
          <Link to="/forgot-password">
            Request another reset link
          </Link>
        </p>
      </form>
    </main>
  );
}
