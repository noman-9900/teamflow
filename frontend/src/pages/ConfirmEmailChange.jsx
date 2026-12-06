
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/axios";

export default function ConfirmEmailChange() {
  const [params] = useSearchParams();
  const token = params.get("token");

  const [status, setStatus] = useState(token ? "confirming" : "error");
  const [message, setMessage] = useState(
    token
      ? "Confirming your new email address..."
      : "This email confirmation link is incomplete."
  );

  useEffect(() => {
    if (!token) return;

    let active = true;

    api
      .post("/users/email-change/confirm", { token })
      .then(() => {
        if (!active) return;

        setStatus("success");
        setMessage(
          "Your email address has been updated and verified. You can now sign in using your new email."
        );
      })
      .catch((err) => {
        if (!active) return;

        setStatus("error");
        setMessage(
          err.response?.data?.error?.message ||
            "This confirmation link is invalid or has expired."
        );
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <Link to="/login" className="auth-brand">
          <span className="brand-mark">T</span>
          <span>TeamFlow</span>
        </Link>

        <p className="eyebrow">EMAIL CONFIRMATION</p>

        <h1>
          {status === "success"
            ? "Email updated"
            : status === "error"
              ? "Confirmation failed"
              : "Confirming email"}
        </h1>

        <p
          className={
            status === "error"
              ? "error"
              : status === "success"
                ? "success"
                : "auth-description"
          }
          role="status"
        >
          {message}
        </p>

        {status !== "confirming" && (
          <Link className="primary-link" to="/login">
            Go to sign in
          </Link>
        )}
      </section>
    </main>
  );
}
