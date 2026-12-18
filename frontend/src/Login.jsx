import { useState } from "react";
import "./Login.css";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://localhost:8080/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: username.trim(),
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Login failed"
        );
      }

      if (!data.token) {
        throw new Error("Authentication token missing");
      }

      setPassword("");
      onLogin(data);

    } catch (err) {
      setError(
        err.message === "Failed to fetch"
          ? "Unable to connect to backend server."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sh-login-page">
      <div className="sh-login-card">

        <div className="sh-login-logo">SH</div>

        <h1>StudentHub</h1>

        <p className="sh-login-subtitle">
          Welcome back! Sign in to your account.
        </p>

        {error && (
          <div className="sh-login-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>

          <div className="sh-login-field">
            <label htmlFor="login-username">
              Username
            </label>

            <input
              id="login-username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) =>
                setUsername(e.target.value)
              }
              autoComplete="username"
              required
            />
          </div>

          <div className="sh-login-field">
            <label htmlFor="login-password">
              Password
            </label>

            <div className="sh-password-wrapper">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="sh-password-toggle"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="sh-login-button"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>

        </form>

        <div className="sh-login-footer">
          Secure Student & Administrator Portal
        </div>

        <p className="sh-login-copyright">
          © 2026 StudentHub
        </p>

      </div>
    </div>
  );
}