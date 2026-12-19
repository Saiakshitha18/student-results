import { useEffect, useState } from "react";
import Login from "./Login";
import StudentDashboard from "./StudentDashboard";
import StudentAccountForm from "./StudentAccountForm";
import ManageStudentAccounts from "./ManageStudentAccounts";
import AttendanceManagement from "./AttendanceManagement";
import TimetableManagement from "./TimetableManagement";
import "./App.css";
const BASE_URL = "http://localhost:8080/api";

const subjects = [
  ["maths", "Mathematics"],
  ["physics", "Physics"],
  ["chemistry", "Chemistry"],
  ["english", "English"],
  ["computerScience", "Computer Science"],
];

const emptyForm = {
  studentName: "",
  rollNumber: "",
  className: "",
  maths: "",
  physics: "",
  chemistry: "",
  english: "",
  computerScience: "",
};

async function authenticatedFetch(url, options = {}) {
  const token = sessionStorage.getItem("token");

  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    sessionStorage.removeItem("token");
    window.location.reload();
    throw new Error("Session expired. Please login again.");
  }

  return response;
}

async function getData(path) {
  const response = await authenticatedFetch(
    `${BASE_URL}${path}`
  );

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json();
}

function money(value) {
  if (value == null) return "—";

  return Number(value).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

function Dashboard() {
  const [students, setStudents] = useState([]);
  const [rollNumber, setRollNumber] = useState("");
  const [profile, setProfile] = useState(null);
  const [result, setResult] = useState(null);
  const [fee, setFee] = useState(null);
  const [payments, setPayments] = useState([]);
  const [paymentForm, setPaymentForm] = useState(null);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [showManageAccounts, setShowManageAccounts] = useState(false);
  const [showAttendance, setShowAttendance] = useState(false);
  const [showTimetable, setShowTimetable] = useState(false);

  async function loadStudents() {
    try {
      const data = await getData("/students");
      setStudents(data);
    } catch {
      setError("Unable to connect to the backend.");
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  async function searchStudent(event) {
    event?.preventDefault();

    const roll = rollNumber.trim();

    if (!roll) {
      setError("Please enter a roll number.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");
    setProfile(null);
    setResult(null);
    setFee(null);
    setPayments([]);
    setPaymentError("");
    setSearched(true);

    const encodedRoll = encodeURIComponent(roll);

    try {
      const [profileResponse, resultResponse, feeResponse, paymentResponse] =
        await Promise.allSettled([
          getData(`/profiles/roll/${encodedRoll}`),
          getData(`/students/roll/${encodedRoll}`),
          getData(`/fees/roll/${encodedRoll}`),
          getData(`/payments/roll/${encodedRoll}`),
        ]);

      if (profileResponse.status === "fulfilled") {
        setProfile(profileResponse.value);
      }

      if (resultResponse.status === "fulfilled") {
        setResult(resultResponse.value);
      }

      if (feeResponse.status === "fulfilled") {
        const data = feeResponse.value;

        if (Array.isArray(data)) {
          setFee(
            data.find(
              (item) => item.academicYear === "2026-2027"
            ) || data[0] || null
          );
        } else {
          setFee(data);
        }
      }

      if (paymentResponse.status === "fulfilled") {
        setPayments(paymentResponse.value);
      } else {
        setPaymentError("Unable to load payment history.");
      }
      const missing = [];

      if (profileResponse.status === "rejected") {
        missing.push("academic profile");
      }

      if (resultResponse.status === "rejected") {
        missing.push("examination result");
      }

      if (feeResponse.status === "rejected") {
        missing.push("fee details");
      }

      if (missing.length > 0) {
        setError(`Unable to retrieve: ${missing.join(", ")}.`);
      }
    } finally {
      setLoading(false);
    }
  }

  async function recordPayment(event) {
    event.preventDefault();
    if (paymentBusy || !fee || !paymentForm) return;
    const amount = Number(paymentForm.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > Number(fee.pendingFee)) {
      setPaymentError("Enter an amount within the pending fee.");
      return;
    }
    setPaymentBusy(true);
    setPaymentError("");
    try {
      const response = await authenticatedFetch(`${BASE_URL}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...paymentForm, amount, studentFeeId: fee.id ?? fee.studentFeeId }),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        throw new Error(detail.detail || detail.message || (response.status === 409 ? "Duplicate transaction reference." : response.status === 400 ? "Invalid payment or amount exceeds pending fee." : `Payment failed (${response.status}).`));
      }
      setPaymentForm(null);
      await searchStudent();
      setMessage("Payment recorded successfully. Check the refreshed fee details.");
    } catch (err) {
      setPaymentError(err.message);
    } finally {
      setPaymentBusy(false);
    }
  }

  function showAllStudents() {
    setSearched(false);
    setRollNumber("");
    setProfile(null);
    setResult(null);
    setFee(null);
    setPayments([]);
    setPaymentError("");
    setError("");
    setMessage("");
    loadStudents();
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowForm(true);
    setError("");
  }

  function openEditForm(student) {
    setEditingId(student.id);
    setForm({ ...student });
    setShowForm(true);
    setError("");
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function saveStudent(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const marks = subjects.map(([key]) => Number(form[key]));

    const totalMarks = marks.reduce(
      (total, mark) => total + mark,
      0
    );

    const percentage = totalMarks / 5;

    const payload = {
      ...form,
      ...Object.fromEntries(
        subjects.map(([key]) => [key, Number(form[key])])
      ),
      totalMarks,
      percentage,
      result: marks.every((mark) => mark >= 35)
        ? "PASS"
        : "FAIL",
    };

    try {
      const url = editingId
        ? `${BASE_URL}/students/${editingId}`
        : `${BASE_URL}/students`;

      const response = await authenticatedFetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Unable to save student result.");
      }

      setShowForm(false);
      await loadStudents();

      if (searched) {
        await searchStudent();
      }

      setMessage("Student result saved successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteStudent(id) {
    if (!window.confirm("Delete this examination result?")) {
      return;
    }

    try {
      const response = await authenticatedFetch(
        `${BASE_URL}/students/${id}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Unable to delete result.");
      }

      if (searched) {
        setResult(null);
      }

      await loadStudents();
      setMessage("Result deleted successfully.");
    } catch (err) {
      setError(err.message);
    }
  }

  const passed = students.filter(
    (student) => student.result === "PASS"
  ).length;

  const failed = students.filter(
    (student) => student.result === "FAIL"
  ).length;

  const average = students.length
    ? (
        students.reduce(
          (sum, student) =>
            sum + Number(student.percentage || 0),
          0
        ) / students.length
      ).toFixed(2)
    : "0.00";

  const visibleStudents = students.filter(
    (student) => filter === "ALL" || student.result === filter
  );

  const feeProgress =
    fee && Number(fee.totalFee) > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (Number(fee.paidFee) / Number(fee.totalFee)) * 100
          )
        )
      : 0;

  return (
    <div className="portal">

      <aside className="sidebar">
        <div className="brand"> StudentHub</div>
        <p>Management Portal</p>

        <div className="nav-heading">WORKSPACE</div>

        <button
          className="nav-button active"
          onClick={showAllStudents}
          disabled={loading}
        >
          Dashboard
        </button>

        <a className="nav-button" href="#student-search">
          Search Student
        </a>

        <button
          className="nav-button"
          onClick={openAddForm}
        >
          Add Result
        </button>
        <button
  className="nav-button"
  onClick={() => {
    setMessage("");
    setError("");
    setShowAccountForm(true);
  }}
>
  Create Student Account
</button>
<button
  className="nav-button"
  onClick={() => setShowManageAccounts(true)}
>
  Manage Student Accounts
</button>

<button
  className="nav-button"
  onClick={() => setShowAttendance(true)}
>
  Attendance Management
</button>
<button
  className="nav-button"
  onClick={() => setShowTimetable(true)}
>
  Timetable Management
</button>

        <div className="sidebar-footer">
          Academic Year 2026–2027
        </div>
      </aside>

      <main className="main-content">

        <header className="topbar">
          <span>Workspace / Student Management</span>
          <span>Admin Portal</span>
        </header>

        <section className="page-content">

          <div className="page-heading">
            <div>
              <span className="eyebrow">ACADEMIC OVERVIEW</span>
              <h1>Student Management</h1>
              <p>
                Manage academic records, results and college fees.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={openAddForm}
            >
              + Add Result
            </button>
          </div>

          <div className="stats-grid">

            <div className="stat-card">
              <span>Total Results</span>
              <h2>{students.length}</h2>
              <small>Registered result records</small>
            </div>

            <div className="stat-card">
              <span>Passed Students</span>
              <h2 className="green">{passed}</h2>
              <small>Successful results</small>
            </div>

            <div className="stat-card">
              <span>Failed Students</span>
              <h2 className="red">{failed}</h2>
              <small>Need improvement</small>
            </div>

            <div className="stat-card">
              <span>Average Score</span>
              <h2 className="blue">{average}%</h2>
              <small>Overall performance</small>
            </div>

          </div>

          <section className="panel" id="student-search">

            <h2>Search Student by Roll Number</h2>
            <p className="muted">
              View academic information, marks and fee details.
            </p>

            <form
              className="search-form"
              onSubmit={searchStudent}
            >
              <input
                type="text"
                placeholder="Enter roll number (e.g. STU006)"
                value={rollNumber}
                onChange={(event) =>
                  setRollNumber(event.target.value)
                }
              />

              <button
                className="primary-button"
                disabled={loading}
              >
                {loading ? "Searching..." : "Search Student"}
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={showAllStudents}
                disabled={loading}
              >
                Show All Students
              </button>
            </form>

          </section>

          {error && (
            <div className="error-message">{error}</div>
          )}

          {message && (
            <div className="success-message">{message}</div>
          )}

          {loading && (
            <div className="panel">Loading student details...</div>
          )}

          {searched && !loading && (
            <>

              {(profile || result) && (
                <section className="profile-banner">

                  <div className="avatar">
                    {(profile?.studentName ||
                      result?.studentName ||
                      "S").charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h2>
                      {profile?.studentName || result?.studentName}
                    </h2>

                    <p>
                      {profile?.rollNumber || result?.rollNumber}
                      {" | "}
                      {profile?.course || result?.className}
                      {profile?.department
                        ? ` | ${profile.department}`
                        : ""}
                    </p>
                  </div>

                  {profile?.status && (
                    <span className="profile-status">
                      {profile.status}
                    </span>
                  )}

                </section>
              )}

              <div className="details-grid">

                <section className="panel">
                  <h2> Academic Information</h2>

                  {profile ? (
                    <div className="info-grid">

                      {[
                        ["Student Name", profile.studentName],
                        ["Roll Number", profile.rollNumber],
                        ["Course", profile.course],
                        ["Department", profile.department],
                        ["Studying Year", `Year ${profile.studyingYear}`],
                        ["Semester", profile.semester],
                        ["Academic Year", profile.academicYear],
                        ["Admission Date", profile.admissionDate],
                        ["Email", profile.email],
                        ["Phone Number", profile.phoneNumber],
                      ].map(([label, value]) => (
                        <div className="info-item" key={label}>
                          <span>{label}</span>
                          <strong>{value ?? "Not available"}</strong>
                        </div>
                      ))}

                    </div>
                  ) : (
                    <p className="muted">
                      Academic information is not available.
                    </p>
                  )}
                </section>

                <section className="panel">
                  <h2> College Fee Details</h2>

                  {fee ? (
                    <>

                      <div className="fee-grid">

                        <div className="fee-card">
                          <span>Total Fee</span>
                          <h3>{money(fee.totalFee)}</h3>
                        </div>

                        <div className="fee-card paid-card">
                          <span>Paid Fee</span>
                          <h3>{money(fee.paidFee)}</h3>
                        </div>

                        <div className="fee-card pending-card">
                          <span>Pending Fee</span>
                          <h3>{money(fee.pendingFee)}</h3>
                        </div>

                      </div>

                      <div className="progress-heading">
                        <span>Payment Progress</span>
                        <strong>{feeProgress.toFixed(0)}%</strong>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${feeProgress}%` }}
                        />
                      </div>

                      <div className="fee-bottom">
                        <div>
                          <span className="muted">Payment Status</span>
                          <p>
                            <span
                              className={`badge ${String(
                                fee.paymentStatus || ""
                              ).toLowerCase()}`}
                            >
                              {fee.paymentStatus}
                            </span>
                          </p>
                        </div>

                        <div>
                          <span className="muted">Due Date</span>
                          <p><strong>{fee.dueDate || "—"}</strong></p>
                        </div>
                      </div>

                      <p className="muted">
                        Academic Year: {fee.academicYear}
                      </p>
                      <button className="primary-button payment-button"
                        disabled={paymentBusy || !(Number(fee.pendingFee) > 0) || (fee.id ?? fee.studentFeeId) == null}
                        onClick={() => { setPaymentError(""); setPaymentForm({ amount: "", paymentMethod: "UPI", transactionReference: "", remarks: "" }); }}>
                        {Number(fee.pendingFee) === 0 ? "Fully Paid" : "Record Payment"}
                      </button>

                    </>
                  ) : (
                    <p className="muted">
                      Fee information is not available.
                    </p>
                  )}

                </section>

              </div>

              <section className="panel">
                <h2>Payment Transaction History</h2>
                {paymentError && !paymentForm && <div className="error-message">{paymentError}</div>}
                <div className="table-wrapper"><table>
                  <thead><tr><th>Date</th><th>Fee ID</th><th>Method</th><th>Reference</th><th>Amount</th><th>Remarks</th></tr></thead>
                  <tbody>{payments.map(p => <tr key={p.id}><td>{p.paymentDate ? new Date(p.paymentDate).toLocaleString("en-IN") : "—"}</td><td>{p.studentFeeId}</td><td>{p.paymentMethod}</td><td>{p.transactionReference}</td><td>{money(p.amount)}</td><td>{p.remarks}</td></tr>)}
                  {!payments.length && <tr><td colSpan="6">No recorded transactions.</td></tr>}</tbody>
                </table></div>
                <p className="muted">History includes recorded payments across academic years, not necessarily the opening paid balance.</p>
              </section>
              <section className="panel">
                <h2> Examination Results</h2>

                {result ? (
                  <>

                    <div className="marks-list">

                      {subjects.map(([key, label]) => (
                        <div className="mark-row" key={key}>

                          <span>{label}</span>

                          <div className="mark-track">
                            <div
                              className={
                                Number(result[key]) >= 35
                                  ? "mark-fill"
                                  : "mark-fill failed-mark"
                              }
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, Number(result[key]) || 0)
                                )}%`,
                              }}
                            />
                          </div>

                          <strong>{result[key]}/100</strong>

                        </div>
                      ))}

                    </div>

                    <div className="result-summary">

                      <div>
                        <span>Total Marks</span>
                        <h2>{result.totalMarks}/500</h2>
                      </div>

                      <div>
                        <span>Percentage</span>
                        <h2 className="blue">
                          {Number(result.percentage).toFixed(2)}%
                        </h2>
                      </div>

                      <div>
                        <span>Final Result</span>
                        <h2
                          className={
                            result.result === "PASS" ? "green" : "red"
                          }
                        >
                          {result.result}
                        </h2>
                      </div>

                    </div>

                    <div className="action-row">
                      <button
                        className="edit-button"
                        onClick={() => openEditForm(result)}
                      >
                        Edit Result
                      </button>

                      <button
                        className="delete-button"
                        onClick={() => deleteStudent(result.id)}
                      >
                        Delete Result
                      </button>
                    </div>

                  </>
                ) : (
                  <p className="muted">
                    Examination results are not available.
                  </p>
                )}

              </section>

            </>
          )}

          {!searched && (
            <section className="panel">

              <div className="table-heading">
                <h2>All Student Results</h2>

                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                >
                  <option value="ALL">All Results</option>
                  <option value="PASS">Passed</option>
                  <option value="FAIL">Failed</option>
                </select>
              </div>

              <div className="table-wrapper">
                <table>

                  <thead>
                    <tr>
                      <th>Roll Number</th>
                      <th>Student Name</th>
                      <th>Class</th>
                      <th>Total Marks</th>
                      <th>Percentage</th>
                      <th>Result</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>

                    {visibleStudents.map((student) => (
                      <tr key={student.id}>

                        <td>{student.rollNumber}</td>
                        <td>{student.studentName}</td>
                        <td>{student.className}</td>
                        <td>{student.totalMarks}/500</td>
                        <td>
                          {Number(student.percentage).toFixed(2)}%
                        </td>

                        <td>
                          <span
                            className={`badge ${student.result.toLowerCase()}`}
                          >
                            {student.result}
                          </span>
                        </td>

                        <td>
                          <div className="action-row">

                            <button
                              className="edit-button"
                              onClick={() => openEditForm(student)}
                            >
                              Edit
                            </button>

                            <button
                              className="delete-button"
                              onClick={() => deleteStudent(student.id)}
                            >
                              Delete
                            </button>

                          </div>
                        </td>

                      </tr>
                    ))}

                    {visibleStudents.length === 0 && (
                      <tr>
                        <td colSpan="7">No results found.</td>
                      </tr>
                    )}

                  </tbody>

                </table>
              </div>

            </section>
          )}

        </section>

        <footer className="footer">
          StudentHub — Student Management System
        </footer>

      </main>
      {showAttendance && (
  <AttendanceManagement
    authenticatedFetch={authenticatedFetch}
    onClose={() => setShowAttendance(false)}
  />
)}
      {showTimetable && (
  <TimetableManagement
    authenticatedFetch={authenticatedFetch}
    onClose={() => setShowTimetable(false)}
  />
)}
      {showManageAccounts && (
  <ManageStudentAccounts
    authenticatedFetch={authenticatedFetch}
    onClose={() => setShowManageAccounts(false)}
  />
)}

      {showAccountForm && (
  <StudentAccountForm
    students={students}
    authenticatedFetch={authenticatedFetch}
    onClose={() => setShowAccountForm(false)}
    onSuccess={(successMessage) => {
      setShowAccountForm(false);
      setMessage(successMessage);
    }}
  />
)}

      {paymentForm && (
        <div className="modal-overlay"><div className="modal">
          <h2>Record Fee Payment</h2>
          <p>Pending fee: {money(fee?.pendingFee)}</p>
          {paymentError && <div className="error-message">{paymentError}</div>}
          <form onSubmit={recordPayment}>
            <div className="form-grid">
              <label>Amount<input type="number" min="0.01" step="0.01" max={fee?.pendingFee} required value={paymentForm.amount} onChange={e => setPaymentForm(p => ({...p, amount: e.target.value}))}/></label>
              <label>Payment Method<select value={paymentForm.paymentMethod} onChange={e => setPaymentForm(p => ({...p, paymentMethod: e.target.value}))}>{["UPI", "CASH", "CARD", "BANK_TRANSFER"].map(m => <option key={m}>{m}</option>)}</select></label>
              <label>Transaction Reference<input required maxLength={100} value={paymentForm.transactionReference} onChange={e => setPaymentForm(p => ({...p, transactionReference: e.target.value}))}/></label>
              <label>Remarks<input maxLength={255} value={paymentForm.remarks} onChange={e => setPaymentForm(p => ({...p, remarks: e.target.value}))}/></label>
            </div>
            <p className="muted">Records a payment only. No money is transferred.</p>
            <div className="modal-actions"><button type="button" className="secondary-button" disabled={paymentBusy} onClick={() => {setPaymentForm(null); setPaymentError("");}}>Cancel</button><button className="primary-button" disabled={paymentBusy}>{paymentBusy ? "Recording..." : "Record Payment"}</button></div>
          </form>
        </div></div>
      )}
      {showForm && (
        <div className="modal-overlay">

          <div className="modal">

            <h2>
              {editingId ? "Edit Student Result" : "Add Student Result"}
            </h2>

            {error && (
              <div className="error-message">{error}</div>
            )}

            <form onSubmit={saveStudent}>

              <div className="form-grid">

                <label>
                  Student Name
                  <input
                    name="studentName"
                    value={form.studentName}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Roll Number
                  <input
                    name="rollNumber"
                    value={form.rollNumber}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Class
                  <input
                    name="className"
                    value={form.className}
                    onChange={handleChange}
                    required
                  />
                </label>

                {subjects.map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input
                      type="number"
                      name={key}
                      min="0"
                      max="100"
                      value={form[key]}
                      onChange={handleChange}
                      required
                    />
                  </label>
                ))}

              </div>

              <div className="modal-actions">

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Result"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);

  function handleLogin(data) {
    sessionStorage.setItem("token", data.token);
    setUser(data);
  }

  function handleLogout() {
    sessionStorage.removeItem("token");
    setUser(null);
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  if (user.role === "STUDENT") {
    return (
      <StudentDashboard
        user={user}
        token={user.token}
        onLogout={handleLogout}
      />
    );
  }

  if (user.role !== "ADMIN") {
    return (
      <div>
        <h2>Access denied</h2>
        <button onClick={handleLogout}>Logout</button>
      </div>
    );
  }

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: "15px",
          padding: "12px 25px",
          backgroundColor: "#ffffff",
        }}
      >
        <strong>Welcome, {user.fullName}</strong>

        <button
          className="primary-button"
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>

      <Dashboard />
    </>
  );
}

export default App;
