import { useEffect, useState } from "react";

const API_URL =
  "http://localhost:8080/api/admin/student-accounts";

export default function ManageStudentAccounts({
  authenticatedFetch,
  onClose,
}) {
  const [accounts, setAccounts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [newPassword, setNewPassword] = useState("");

  async function loadAccounts() {
    setLoading(true);
    setError("");

    try {
      const response = await authenticatedFetch(API_URL);

      if (!response.ok) {
        throw new Error("Unable to load student accounts");
      }

      const data = await response.json();
      setAccounts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  async function updateStatus(account) {
    const enabled = !account.enabled;
    const action = enabled ? "enable" : "disable";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${account.username}?`
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await authenticatedFetch(
        `${API_URL}/${account.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ enabled }),
        }
      );

      if (!response.ok) {
        throw new Error(
          `Unable to update account: ${response.status}`
        );
      }

      const data = await response.json();

      setMessage(data.message);
      await loadAccounts();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(event) {
    event.preventDefault();

    if (!selectedAccount) return;

    if (
      newPassword.trim().length === 0 ||
      newPassword.length < 8 ||
      new TextEncoder().encode(newPassword).length > 72
    ) {
      setError(
        "Password must contain at least 8 characters and not exceed 72 bytes."
      );
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await authenticatedFetch(
        `${API_URL}/${selectedAccount.id}/reset-password`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ newPassword }),
        }
      );

      if (!response.ok) {
        throw new Error(
          `Password reset failed: ${response.status}`
        );
      }

      const data = await response.json();

      setMessage(data.message);
      setNewPassword("");
      setSelectedAccount(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const activeCount = accounts.filter(
    (account) => account.enabled
  ).length;

  const disabledCount = accounts.length - activeCount;

  const filteredAccounts = accounts.filter((account) =>
    [
      account.fullName,
      account.username,
      account.rollNumber,
      account.email,
    ].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(search.toLowerCase().trim())
    )
  );

  return (
    <div className="modal-overlay">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Manage Student Accounts"
        style={{
          width: "95%",
          maxWidth: "1100px",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <h2>Manage Student Accounts</h2>

        <p className="muted">
          Manage student login credentials and account access.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "15px",
            margin: "20px 0",
          }}
        >
          {[
            ["Total Accounts", accounts.length, "#2563eb"],
            ["Active Accounts", activeCount, "#16a34a"],
            ["Disabled Accounts", disabledCount, "#dc2626"],
          ].map(([label, count, color]) => (
            <div
              key={label}
              style={{
                padding: "20px",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
              }}
            >
              <p>{label}</p>

              <h2 style={{ color }}>{count}</h2>
            </div>
          ))}
        </div>

        <input
          type="text"
          aria-label="Search student accounts"
          placeholder="Search by name, username or roll number"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={{
            width: "100%",
            padding: "12px",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            marginBottom: "20px",
            boxSizing: "border-box",
          }}
        />

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        {message && (
          <p
            role="status"
            style={{
              background: "#dcfce7",
              color: "#166534",
              padding: "12px",
              borderRadius: "8px",
            }}
          >
            {message}
          </p>
        )}

        {selectedAccount && (
          <form
            onSubmit={resetPassword}
            style={{
              padding: "20px",
              border: "1px solid #cbd5e1",
              borderRadius: "10px",
              marginBottom: "20px",
            }}
          >
            <h3>
              Reset Password: {selectedAccount.username}
            </h3>

            <input
              type="password"
              aria-label="New password"
              autoComplete="new-password"
              placeholder="Enter new password"
              value={newPassword}
              minLength={8}
              maxLength={72}
              required
              disabled={busy}
              onChange={(event) =>
                setNewPassword(event.target.value)
              }
              style={{
                width: "100%",
                padding: "12px",
                margin: "15px 0",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                boxSizing: "border-box",
              }}
            />

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                disabled={busy}
                onClick={() => {
                  setSelectedAccount(null);
                  setNewPassword("");
                  setError("");
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={busy}
              >
                {busy ? "Saving..." : "Save New Password"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p>Loading student accounts...</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%" }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student Name</th>
                  <th>Roll Number</th>
                  <th>Username</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredAccounts.map((account) => (
                  <tr key={account.id}>
                    <td>{account.id}</td>
                    <td>{account.fullName}</td>
                    <td>{account.rollNumber}</td>
                    <td>{account.username}</td>

                    <td>
                      <span
                        style={{
                          color: account.enabled
                            ? "#166534"
                            : "#991b1b",
                          background: account.enabled
                            ? "#dcfce7"
                            : "#fee2e2",
                          padding: "5px 10px",
                          borderRadius: "15px",
                          fontWeight: "600",
                        }}
                      >
                        {account.enabled
                          ? "Active"
                          : "Disabled"}
                      </span>
                    </td>

                    <td>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          className="secondary-button"
                          disabled={busy}
                          onClick={() => {
                            setSelectedAccount(account);
                            setNewPassword("");
                            setError("");
                            setMessage("");
                          }}
                        >
                          Reset Password
                        </button>

                        <button
                          disabled={busy}
                          onClick={() =>
                            updateStatus(account)
                          }
                          style={{
                            background: account.enabled
                              ? "#dc2626"
                              : "#16a34a",
                            color: "white",
                            border: "none",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            cursor: busy
                              ? "not-allowed"
                              : "pointer",
                          }}
                        >
                          {account.enabled
                            ? "Disable"
                            : "Enable"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredAccounts.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      style={{ textAlign: "center" }}
                    >
                      No student accounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div
          className="modal-actions"
          style={{ marginTop: "20px" }}
        >
          <button
            className="secondary-button"
            disabled={busy || loading}
            onClick={loadAccounts}
          >
            Refresh
          </button>

          <button
            className="primary-button"
            disabled={busy}
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}