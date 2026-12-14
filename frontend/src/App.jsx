
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:8080/api/students";

const subjects = [
  { key: "maths", label: "Maths" },
  { key: "physics", label: "Physics" },
  { key: "chemistry", label: "Chemistry" },
  { key: "english", label: "English" },
  { key: "computerScience", label: "Computer Science" },
];

const emptyForm = {
  studentName: "",
  rollNumber: "",
  className: "10-A",
  maths: "",
  physics: "",
  chemistry: "",
  english: "",
  computerScience: "",
};

function App() {
  const [students, setStudents] = useState([]);
  const [rollNumber, setRollNumber] = useState("");
  const [searchedStudent, setSearchedStudent] = useState(null);
  const [searchMode, setSearchMode] = useState(false);
  const [searching, setSearching] = useState(false);

  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadStudents() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Unable to load students: HTTP " + response.status);
      }

      const data = await response.json();
      setStudents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  // Calls the existing Spring Boot roll-number API.
  async function handleRollSearch(event) {
    event.preventDefault();

    const roll = rollNumber.trim();

    if (!roll) {
      setError("Please enter a roll number.");
      return;
    }

    setSearching(true);
    setError("");
    setMessage("");
    setSearchedStudent(null);
    setSearchMode(true);

    try {
      const response = await fetch(
        `${API_URL}/roll/${encodeURIComponent(roll)}`
      );

      if (response.status === 404) {
        throw new Error("No student found for roll number: " + roll);
      }

      if (!response.ok) {
        throw new Error("Search failed: HTTP " + response.status);
      }

      const student = await response.json();
      setSearchedStudent(student);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  function showAllStudents() {
    setSearchMode(false);
    setSearchedStudent(null);
    setRollNumber("");
    setError("");
    loadStudents();
  }

  const visibleStudents = useMemo(() => {
    const data = searchMode
      ? searchedStudent ? [searchedStudent] : []
      : students;

    return data.filter(
      (student) => filter === "ALL" || student.result === filter
    );
  }, [students, searchMode, searchedStudent, filter]);

  const total = students.length;
  const passed = students.filter((s) => s.result === "PASS").length;
  const failed = students.filter((s) => s.result === "FAIL").length;
  const average = total
    ? (
        students.reduce(
          (sum, s) => sum + Number(s.percentage || 0),
          0
        ) / total
      ).toFixed(2)
    : "0.00";

  function openAddForm() {
    setForm({ ...emptyForm });
    setEditingId(null);
    setShowForm(true);
    setError("");
  }

  function openEditForm(student) {
    const values = {};

    Object.keys(emptyForm).forEach((key) => {
      values[key] = student[key] ?? "";
    });

    setForm(values);
    setEditingId(student.id);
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

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const marks = subjects.map(({ key }) => Number(form[key]));

    if (
      subjects.some(
        ({ key }) =>
          form[key] === "" ||
          !Number.isInteger(Number(form[key])) ||
          Number(form[key]) < 0 ||
          Number(form[key]) > 100
      )
    ) {
      setError("Marks must be whole numbers between 0 and 100.");
      return;
    }

    const totalMarks = marks.reduce((sum, mark) => sum + mark, 0);
    const percentage = Number((totalMarks / 5).toFixed(2));
    const result = marks.every((mark) => mark >= 35)
      ? "PASS"
      : "FAIL";

    const payload = {
      studentName: form.studentName.trim(),
      rollNumber: form.rollNumber.trim(),
      className: form.className.trim(),
      ...Object.fromEntries(
        subjects.map(({ key }) => [key, Number(form[key])])
      ),
      totalMarks,
      percentage,
      result,
    };

    const editing = editingId !== null;

    setSaving(true);

    try {
      const response = await fetch(
        editing ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        throw new Error("Unable to save student: HTTP " + response.status);
      }

      setShowForm(false);
      setSearchMode(false);
      setSearchedStudent(null);
      setRollNumber("");
      setMessage(
        editing
          ? "Student updated successfully."
          : "Student added successfully."
      );

      await loadStudents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(student) {
    if (!window.confirm(`Delete ${student.studentName}?`)) {
      return;
    }

    setError("");

    try {
      const response = await fetch(`${API_URL}/${student.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Unable to delete student.");
      }

      setSearchMode(false);
      setSearchedStudent(null);
      setRollNumber("");
      setMessage("Student deleted successfully.");

      await loadStudents();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">S</div>
          <div>
            <strong>StudentHub</strong>
            <small>Academic Management</small>
          </div>
        </div>

        <div className="sidebar-section">WORKSPACE</div>
        <div className="nav-item active">▦ &nbsp; Dashboard</div>
        <div className="nav-item">▤ &nbsp; Student Results</div>

        <div className="sidebar-bottom">
          <div className="online-dot" />
          Local Development
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace / <strong>Student Results</strong>
          </div>
          <div className="topbar-right">
            <span className="server-indicator">● Backend API</span>
            <span className="avatar">AD</span>
          </div>
        </header>

        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">ACADEMIC OVERVIEW</div>
              <h1>Student Results</h1>
              <p>Manage student performance and academic records.</p>
            </div>

            <button className="primary-button" onClick={openAddForm}>
              + Add Student
            </button>
          </div>

          <div className="stats">
            <div className="stat-card">
              <span>Total Students</span>
              <strong>{total}</strong>
              <small>Registered records</small>
              <div className="stat-symbol blue">▤</div>
            </div>

            <div className="stat-card">
              <span>Passed Students</span>
              <strong>{passed}</strong>
              <small>Successful results</small>
              <div className="stat-symbol green">✓</div>
            </div>

            <div className="stat-card">
              <span>Failed Students</span>
              <strong>{failed}</strong>
              <small>Need improvement</small>
              <div className="stat-symbol red">!</div>
            </div>

            <div className="stat-card">
              <span>Average Score</span>
              <strong>{average}%</strong>
              <small>Overall performance</small>
              <div className="stat-symbol purple">%</div>
            </div>
          </div>

          <section className="table-panel">
            <div className="panel-heading">
              <div>
                <h2>Search Student by Roll Number</h2>
                <p>Find a single student's academic result using the API.</p>
              </div>
            </div>

            <form className="roll-search-form" onSubmit={handleRollSearch}>
              <input
                className="search-input"
                type="text"
                placeholder="Enter roll number, e.g. STU001"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
              />

              <button
                type="submit"
                className="primary-button"
                disabled={searching}
              >
                {searching ? "Searching..." : "Search Result"}
              </button>

              <button
                type="button"
                className="secondary-button"
                onClick={showAllStudents}
              >
                Show All Students
              </button>
            </form>
          </section>

          {error && <div className="alert error">{error}</div>}
          {message && <div className="alert success">{message}</div>}

          <section className="table-panel results-panel">
            <div className="panel-heading">
              <div>
                <h2>
                  {searchMode
                    ? "Student Search Result"
                    : "All Student Results"}
                </h2>
                <p>
                  {searchMode
                    ? "Showing the student matching your roll number"
                    : "View and manage student records"}
                </p>
              </div>

              <select
                className="filter-select"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="ALL">All Results</option>
                <option value="PASS">Passed</option>
                <option value="FAIL">Failed</option>
              </select>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>ROLL NO.</th>
                    <th>STUDENT</th>
                    <th>CLASS</th>
                    <th>MATHS</th>
                    <th>PHYSICS</th>
                    <th>CHEMISTRY</th>
                    <th>ENGLISH</th>
                    <th>COMPUTER</th>
                    <th>TOTAL</th>
                    <th>SCORE</th>
                    <th>RESULT</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading && !searchMode ? (
                    <tr>
                      <td colSpan="12" className="empty-state">
                        Loading students...
                      </td>
                    </tr>
                  ) : searching ? (
                    <tr>
                      <td colSpan="12" className="empty-state">
                        Searching...
                      </td>
                    </tr>
                  ) : visibleStudents.length === 0 ? (
                    <tr>
                      <td colSpan="12" className="empty-state">
                        No student records to display.
                      </td>
                    </tr>
                  ) : (
                    visibleStudents.map((student) => (
                      <tr key={student.id}>
                        <td className="roll">{student.rollNumber}</td>

                        <td>
                          <div className="student-cell">
                            <span className="student-avatar">
                              {String(student.studentName || "?")
                                .charAt(0)
                                .toUpperCase()}
                            </span>
                            <strong>{student.studentName}</strong>
                          </div>
                        </td>

                        <td>{student.className}</td>
                        <td>{student.maths}</td>
                        <td>{student.physics}</td>
                        <td>{student.chemistry}</td>
                        <td>{student.english}</td>
                        <td>{student.computerScience}</td>
                        <td className="strong-cell">{student.totalMarks}</td>
                        <td className="score">
                          {Number(student.percentage).toFixed(2)}%
                        </td>

                        <td>
                          <span
                            className={`result-badge ${
                              student.result === "PASS" ? "pass" : "fail"
                            }`}
                          >
                            {student.result}
                          </span>
                        </td>

                        <td>
                          <div className="actions">
                            <button onClick={() => openEditForm(student)}>
                              Edit
                            </button>
                            <button
                              className="delete-button"
                              onClick={() => handleDelete(student)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              Showing {visibleStudents.length} student(s)
            </div>
          </section>
        </div>
      </main>

      {showForm && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <div>
                <h2>
                  {editingId !== null
                    ? "Edit Student"
                    : "Add New Student"}
                </h2>
                <p>Enter student information and subject marks.</p>
              </div>

              <button
                className="close-button"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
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
              </div>

              <h3>Subject Marks (out of 100)</h3>

              <div className="form-grid">
                {subjects.map((subject) => (
                  <label key={subject.key}>
                    {subject.label}
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      name={subject.key}
                      value={form[subject.key]}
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
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                    ? "Save Changes"
                    : "Create Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
