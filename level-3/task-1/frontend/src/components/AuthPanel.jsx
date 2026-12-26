import { useState } from "react";
import { apiRequest, setAuthToken } from "../api/client";
import StatusBanner from "./StatusBanner";

export default function AuthPanel({ onAuthSuccess, onClose }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [adminKey, setAdminKey] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        mode === "login"
          ? { email, password }
          : { name, email, password, ...(adminKey.trim() ? { adminKey: adminKey.trim() } : {}) };

      const data = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setAuthToken(data.token);
      onAuthSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="panel auth-box" aria-labelledby="auth-heading">
      <div className="tabs">
        <button
          type="button"
          className={mode === "login" ? "" : "btn-secondary"}
          onClick={() => { setMode("login"); setError(""); }}
        >
          Login
        </button>
        <button
          type="button"
          className={mode === "signup" ? "" : "btn-secondary"}
          onClick={() => { setMode("signup"); setError(""); }}
        >
          Sign Up
        </button>
      </div>

      <h2 id="auth-heading">{mode === "login" ? "Welcome Back" : "Create Account"}</h2>
      <StatusBanner message={error} type="error" />

      <form onSubmit={handleSubmit}>
        {mode === "signup" && (
          <div className="field">
            <label htmlFor="auth-name">Full Name</label>
            <input
              id="auth-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {mode === "signup" && (
          <div className="field">
            <label htmlFor="auth-admin-key">Admin Setup Key (optional)</label>
            <input
              id="auth-admin-key"
              type="password"
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              placeholder="Leave blank for normal user"
            />
          </div>
        )}

        <div className="form-actions">
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Please wait..." : mode === "login" ? "Login" : "Sign Up"}
          </button>
          {onClose && (
            <button type="button" className="btn-secondary" onClick={onClose}>
              Back to Catalog
            </button>
          )}
        </div>
      </form>
    </section>
  );
}