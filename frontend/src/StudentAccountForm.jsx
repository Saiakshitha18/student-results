import { useEffect, useState } from "react";

export default function StudentAccountForm({
  students,
  onClose,
  onSuccess,
  authenticatedFetch,
}) {
  const [form, setForm] = useState({
    rollNumber: "",
    username: "",
    email: "",
    password: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [registeredAccounts, setRegisteredAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [accountsLoaded, setAccountsLoaded] = useState(false);

  useEffect(() => {
  async function loadRegisteredAccounts() {
    try {
      const response = await authenticatedFetch(
        "http://localhost:8080/api/admin/student-accounts"
      );

      if (!response.ok) {
        throw new Error("Unable to load registered accounts.");
      }

      const data = await response.json();

      setRegisteredAccounts(data);
      setAccountsLoaded(true);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingAccounts(false);
    }
  }

  loadRegisteredAccounts();
}, [authenticatedFetch]);

  const registeredRollNumbers = new Set(
    registeredAccounts.map((account) =>
      String(account.rollNumber ?? "").trim().toLowerCase()
    )
  );

  const availableStudents = accountsLoaded
    ? students.filter(
        (student) =>
          !registeredRollNumbers.has(
            String(student.rollNumber ?? "").trim().toLowerCase()
          )
      )
    : [];

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function selectStudent(event) {
    const rollNumber = event.target.value;

    setForm((previous) => ({
      ...previous,
      rollNumber,
      username: rollNumber.toLowerCase(),
    }));
  }

  async function createAccount(event) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const response = await authenticatedFetch(
        "http://localhost:8080/api/admin/student-accounts",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...form,
            username: form.username.trim(),
            email: form.email.trim(),
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 409) {
          throw new Error(
            "An account with this roll number, username or email already exists."
          );
        }

        if (response.status === 403) {
          throw new Error(
            "Only administrators can create student accounts."
          );
        }

        if (response.status === 404) {
          throw new Error("Student not found.");
        }

        throw new Error(
          data.detail ||
          data.message ||
          `Account creation failed (${response.status}).`
        );
      }

      setForm({
        rollNumber: "",
        username: "",
        email: "",
        password: "",
      });

      onSuccess(
        `Student account created successfully for ${data.fullName || form.username}.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-title"
      >
        <h2 id="account-title">
          Create Student Account
        </h2>

        <p className="muted">
          Create login credentials for an existing student.
        </p>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={createAccount}>
          <div className="form-grid">
            <label>
              Select Student

              <select
                name="rollNumber"
                value={form.rollNumber}
                onChange={selectStudent}
                required
                disabled={
                  saving ||
                  loadingAccounts ||
                  !accountsLoaded ||
                  availableStudents.length === 0
                }
              >
                <option value="">
                  {loadingAccounts
                    ? "Loading students..."
                    : !accountsLoaded
                    ? "Unable to load accounts"
                    : availableStudents.length === 0
                    ? "All students are registered"
                    : "Select a student"}
                </option>

                {availableStudents.map((student) => (
                  <option
                    key={student.id}
                    value={student.rollNumber}
                  >
                    {student.rollNumber} - {student.studentName}
                  </option>
                ))}
              </select>

              {accountsLoaded && (
                <small className="muted">
                  {availableStudents.length} students available for registration
                </small>
              )}
            </label>

            <label>
              Username

              <input
                type="text"
                name="username"
                value={form.username}
                onChange={handleChange}
                placeholder="Enter username"
                minLength={3}
                maxLength={100}
                pattern="[a-zA-Z0-9._\-]+"
                autoComplete="off"
                required
                disabled={saving}
              />
            </label>

            <label>
              Email Address

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter student email"
                maxLength={150}
                required
                disabled={saving}
              />
            </label>

            <label>
              Password

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                required
                disabled={saving}
              />
            </label>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? "Hide Password" : "Show Password"}
          </button>

          <p className="muted">
            Account role: STUDENT
          </p>

          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={
                saving ||
                loadingAccounts ||
                !accountsLoaded ||
                !form.rollNumber ||
                availableStudents.length === 0
              }
            >
              {saving ? "Creating..." : "Create Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}