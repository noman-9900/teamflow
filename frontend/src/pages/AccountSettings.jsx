
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function AccountSettings() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const run = async (key, action) => {
    setBusy(key);
    setError("");
    setSuccess("");

    try {
      await action();
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          "The request could not be completed."
      );
    } finally {
      setBusy("");
    }
  };

  const saveName = (e) => {
    e.preventDefault();

    run("name", async () => {
      await api.patch("/users/me", { name });
      await refreshUser();
      setSuccess("Your name has been updated.");
    });
  };

  const requestEmail = (e) => {
    e.preventDefault();

    run("email", async () => {
      await api.post("/users/me/email-change", { email });
      setEmail("");
      setSuccess(
        "A confirmation link has been sent to your new email address. Your current email remains active until confirmation."
      );
    });
  };

  const changePassword = (e) => {
    e.preventDefault();

    run("password", async () => {
      await api.post("/users/me/password", {
        currentPassword,
        newPassword,
      });

      setCurrentPassword("");
      setNewPassword("");

      setSuccess(
        "Password updated. Other active sessions have been signed out."
      );
    });
  };

  const deleteAccount = (e) => {
    e.preventDefault();

    if (
      !window.confirm(
        "Delete your TeamFlow account? This action cannot be undone."
      )
    ) {
      return;
    }

    run("delete", async () => {
      await api.delete("/users/me", {
        data: { password: deletePassword },
      });

      await logout().catch(() => {});
      navigate("/register", { replace: true });
    });
  };

  return (
    <>
      <Navbar />

      <main className="container app-content-page account-settings-page">
        <div className="page-heading">
          <div>
            <p className="eyebrow">PERSONAL</p>
            <h1>Personal account</h1>
            <p className="muted">
              Manage your profile, sign-in details and account security.
            </p>
          </div>
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        {success && <p className="success" role="status">{success}</p>}

        <section className="panel account-settings-card">
          <div className="settings-card-heading">
            <div>
              <h2>Profile information</h2>
              <p className="muted">
                Update the name shown across your workspaces.
              </p>
            </div>
          </div>

          <form onSubmit={saveName} className="settings-form">
            <label>
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={80}
                required
              />
            </label>

            <label>
              Email address
              <input value={user?.email || ""} readOnly disabled />
            </label>

            <button
              disabled={busy === "name" || name.trim() === user?.name}
            >
              {busy === "name" ? "Saving..." : "Save profile"}
            </button>
          </form>
        </section>

        <section className="panel account-settings-card">
          <h2>Change email address</h2>
          <p className="muted">
            We will send a confirmation link to the new address. Your current
            email stays active until you confirm it.
          </p>

          <form onSubmit={requestEmail} className="settings-form">
            <label>
              New email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                autoComplete="email"
                required
              />
            </label>

            <button disabled={busy === "email"}>
              {busy === "email" ? "Sending..." : "Send confirmation link"}
            </button>
          </form>
        </section>

        <section className="panel account-settings-card">
          <h2>Password and security</h2>
          <p className="muted">
            Choose a strong password with at least 8 characters. Other active
            sessions will be signed out.
          </p>

          <form onSubmit={changePassword} className="settings-form">
            <label>
              Current password
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>

            <label>
              New password
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                autoComplete="new-password"
                required
              />
            </label>

            <button disabled={busy === "password"}>
              {busy === "password" ? "Updating..." : "Update password"}
            </button>
          </form>
        </section>

        <section className="panel account-settings-card danger-zone">
          <h2>Delete account</h2>
          <p className="muted">
            This permanently deletes your account. Ownership of shared workspaces
            is transferred to the earliest-joined remaining member. Any workspace
            where you are the only member is deleted together with its projects,
            tasks and related records.
          </p>

          <form onSubmit={deleteAccount} className="settings-form">
            <label>
              Confirm with your password
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </label>

            <button
              className="button-danger"
              disabled={busy === "delete"}
            >
              {busy === "delete" ? "Deleting..." : "Delete my account"}
            </button>
          </form>
        </section>
      </main>
    </>
  );
}
