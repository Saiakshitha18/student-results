import { useEffect, useState } from "react";
import "./AttendanceManagement.css";

const BASE_URL = "http://localhost:8080/api";

const SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "English",
  "Computer Science",
];

function todayDate() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function AttendanceManagement({
  authenticatedFetch,
  onClose,
}) {
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [selections, setSelections] = useState({});
  const [date, setDate] = useState(todayDate);
  const [subject, setSubject] = useState("Mathematics");
  const [department, setDepartment] = useState("ALL");
  const [year, setYear] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  async function request(path, options = {}) {
    const response = await authenticatedFetch(
      `${BASE_URL}${path}`,
      options
    );

    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));

      throw new Error(
        detail.detail ||
        detail.message ||
        `Request failed (${response.status})`
      );
    }

    return response.json();
  }

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError("");
      setMessage("");
      setSelections({});
      setSummary(null);
      setRecords([]);

      try {
        const [profiles, attendance] = await Promise.all([
          request("/profiles"),
          request(`/attendance/date/${date}`),
        ]);

        if (!cancelled) {
          setStudents(profiles);
          setRecords(attendance);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [date]);

  const departments = [
    ...new Set(
      students.map((student) => student.department).filter(Boolean)
    ),
  ].sort();

  const years = [
    ...new Set(
      students.map((student) => student.studyingYear).filter(Boolean)
    ),
  ].sort((a, b) => a - b);

  const visibleStudents = students.filter((student) => {
    const matchesDepartment =
      department === "ALL" ||
      student.department === department;

    const matchesYear =
      year === "ALL" ||
      String(student.studyingYear) === year;

    const query = search.trim().toLowerCase();

    const matchesSearch =
      student.studentName.toLowerCase().includes(query) ||
      student.rollNumber.toLowerCase().includes(query);

    return matchesDepartment && matchesYear && matchesSearch;
  });

  const subjectRecords = records.filter(
    (record) =>
      record.subject.trim().toLowerCase() ===
      subject.trim().toLowerCase()
  );

  const recordedByStudent = Object.fromEntries(
    subjectRecords.map((record) => [
      record.studentId,
      record,
    ])
  );

  function getStatus(studentId) {
    return (
      recordedByStudent[studentId]?.status ||
      selections[studentId] ||
      ""
    );
  }

  const present = visibleStudents.filter(
    (student) => getStatus(student.id) === "PRESENT"
  ).length;

  const absent = visibleStudents.filter(
    (student) => getStatus(student.id) === "ABSENT"
  ).length;

  const leave = visibleStudents.filter(
    (student) => getStatus(student.id) === "LEAVE"
  ).length;

  const notMarked =
    visibleStudents.length - present - absent - leave;

  const pendingCount = visibleStudents.filter(
    (student) =>
      selections[student.id] &&
      !recordedByStudent[student.id]
  ).length;

  function changeStatus(studentId, status) {
    setSelections((previous) => ({
      ...previous,
      [studentId]: status,
    }));

    setMessage("");
  }

  function markAllPresent() {
    setSelections((previous) => {
      const updated = { ...previous };

      visibleStudents.forEach((student) => {
        if (!recordedByStudent[student.id]) {
          updated[student.id] = "PRESENT";
        }
      });

      return updated;
    });

    setMessage("");
  }

  function changeSubject(value) {
    if (
      Object.values(selections).some(Boolean) &&
      !window.confirm("Discard unsaved attendance selections?")
    ) {
      return;
    }

    setSubject(value);
    setSelections({});
    setError("");
    setMessage("");
  }

  function changeDate(value) {
    if (!value) return;

    if (
      Object.values(selections).some(Boolean) &&
      !window.confirm("Discard unsaved attendance selections?")
    ) {
      return;
    }

    setLoading(true);
    setDate(value);
  }

  async function saveAttendance() {
    if (saving || loading) return;

    const pending = visibleStudents.filter(
      (student) =>
        selections[student.id] &&
        !recordedByStudent[student.id]
    );

    if (!pending.length) {
      setError("Select attendance for at least one student.");
      return;
    }

    if (
      !window.confirm(
        `Save attendance for ${pending.length} students?`
      )
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    setSummary(null);

    let successCount = 0;
    const failures = [];

    try {
      for (const student of pending) {
        try {
          const saved = await request("/attendance", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              studentId: student.id,
              attendanceDate: date,
              subject,
              status: selections[student.id],
              remarks: "",
            }),
          });

          setRecords((previous) => [...previous, saved]);

          setSelections((previous) => {
            const updated = { ...previous };
            delete updated[student.id];
            return updated;
          });

          successCount++;
        } catch (err) {
          failures.push(
            `${student.rollNumber}: ${err.message}`
          );
        }
      }

      setMessage(
        `${successCount} attendance records saved successfully.`
      );

      if (failures.length) {
        setError(failures.join(" | "));
      }

      try {
        const refreshed = await request(
          `/attendance/date/${date}`
        );

        setRecords(refreshed);
      } catch {
        setError((previous) =>
          `${previous} Unable to refresh attendance. Reopen this page before retrying.`
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function viewSummary(student) {
    setSummaryLoading(true);
    setSummary(null);
    setError("");

    try {
      const data = await request(
        `/attendance/summary/${student.id}`
      );

      setSummary({
        ...data,
        studentName: student.studentName,
        rollNumber: student.rollNumber,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSummaryLoading(false);
    }
  }

  function closePage() {
    if (
      Object.values(selections).some(Boolean) &&
      !window.confirm("Discard unsaved attendance selections?")
    ) {
      return;
    }

    onClose();
  }

  return (
    <div className="attendance-overlay">
      <div className="attendance-modal">

        <div className="attendance-header">
          <div>
            <span className="attendance-eyebrow">
              ACADEMIC MANAGEMENT
            </span>

            <h1>Attendance Management</h1>

            <p>
              Record and monitor student attendance.
            </p>
          </div>

          <button
            className="attendance-close"
            onClick={closePage}
            disabled={saving}
          >
            Close
          </button>
        </div>

        <div className="attendance-filters">

          <label>
            Attendance Date
            <input
              type="date"
              value={date}
              max={todayDate()}
              disabled={saving}
              onChange={(e) => changeDate(e.target.value)}
            />
          </label>

          <label>
            Subject
            <select
              value={subject}
              disabled={saving || loading}
              onChange={(e) => changeSubject(e.target.value)}
            >
              {SUBJECTS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>

          <label>
            Department
            <select
              value={department}
              disabled={saving || loading}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="ALL">All Departments</option>

              {departments.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>

          <label>
            Studying Year
            <select
              value={year}
              disabled={saving || loading}
              onChange={(e) => setYear(e.target.value)}
            >
              <option value="ALL">All Years</option>

              {years.map((item) => (
                <option key={item} value={item}>
                  Year {item}
                </option>
              ))}
            </select>
          </label>

        </div>

        <div className="attendance-stats">

          {[
            ["Total Students", visibleStudents.length, "total"],
            ["Present", present, "present"],
            ["Absent", absent, "absent"],
            ["Leave", leave, "leave"],
            ["Not Marked", notMarked, "unmarked"],
          ].map(([label, value, type]) => (
            <div
              className={`attendance-stat ${type}`}
              key={label}
            >
              <span>{label}</span>
              <h2>{value}</h2>
            </div>
          ))}

        </div>

        {error && (
          <div className="attendance-error">{error}</div>
        )}

        {message && (
          <div className="attendance-success">{message}</div>
        )}

        <div className="attendance-toolbar">

          <input
            type="search"
            placeholder="Search name or roll number..."
            value={search}
            disabled={saving}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button
            className="attendance-secondary"
            disabled={saving || loading || !!error}
            onClick={markAllPresent}
          >
            Mark All Present
          </button>

        </div>

        {loading ? (
          <p>Loading attendance...</p>
        ) : (
          <div className="attendance-table-wrapper">

            <table className="attendance-table">

              <thead>
                <tr>
                  <th>Roll Number</th>
                  <th>Student Name</th>
                  <th>Department</th>
                  <th>Year</th>
                  <th>Attendance</th>
                  <th>Record Status</th>
                  <th>Summary</th>
                </tr>
              </thead>

              <tbody>

                {visibleStudents.map((student) => {
                  const saved =
                    recordedByStudent[student.id];

                  const status = getStatus(student.id);

                  return (
                    <tr key={student.id}>

                      <td>{student.rollNumber}</td>

                      <td>
                        <strong>{student.studentName}</strong>
                      </td>

                      <td>{student.department || "-"}</td>

                      <td>Year {student.studyingYear}</td>

                      <td>
                        <select
                          className={`attendance-select ${
                            status.toLowerCase()
                          }`}
                          value={status}
                          disabled={!!saved || saving}
                          onChange={(e) =>
                            changeStatus(
                              student.id,
                              e.target.value
                            )
                          }
                        >
                          <option value="">Not Marked</option>
                          <option value="PRESENT">Present</option>
                          <option value="ABSENT">Absent</option>
                          <option value="LEAVE">Leave</option>
                        </select>
                      </td>

                      <td>
                        <span
                          className={
                            saved
                              ? "attendance-recorded"
                              : "attendance-pending"
                          }
                        >
                          {saved
                            ? "Recorded"
                            : status
                            ? "Unsaved"
                            : "Pending"}
                        </span>
                      </td>

                      <td>
                        <button
                          className="attendance-view"
                          disabled={saving || summaryLoading}
                          onClick={() => viewSummary(student)}
                        >
                          View
                        </button>
                      </td>

                    </tr>
                  );
                })}

                {!visibleStudents.length && (
                  <tr>
                    <td colSpan="7">No students found.</td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>
        )}

        {summaryLoading && <p>Loading summary...</p>}

        {summary && (
          <div className="attendance-summary">

            <div className="attendance-summary-header">
              <div>
                <h2>{summary.studentName}</h2>
                <p>{summary.rollNumber} - Overall Attendance</p>
              </div>

              <button
                className="attendance-secondary"
                onClick={() => setSummary(null)}
              >
                Hide
              </button>
            </div>

            <div className="attendance-percentage">
              {Number(summary.attendancePercentage).toFixed(2)}%
            </div>

            <div className="attendance-progress">
              <div
                style={{
                  width: `${summary.attendancePercentage}%`,
                  background:
                    summary.attendanceStatus === "GOOD"
                      ? "#16a34a"
                      : "#dc2626",
                }}
              />
            </div>

            <div className="attendance-summary-details">
              <span>Total: {summary.totalClasses}</span>
              <span>Present: {summary.present}</span>
              <span>Absent: {summary.absent}</span>
              <span>Leave: {summary.leave}</span>
            </div>

            <p>
              <strong>
                {summary.attendanceStatus === "NO_RECORDS"
                  ? "No attendance recorded"
                  : summary.attendanceStatus === "GOOD"
                  ? "Good Attendance"
                  : "Low Attendance - Below 75%"}
              </strong>
            </p>

          </div>
        )}

        <div className="attendance-footer">

          <span>
            {pendingCount} unsaved records in current selection
          </span>

          <button
            className="attendance-primary"
            disabled={
              saving ||
              loading ||
              pendingCount === 0
            }
            onClick={saveAttendance}
          >
            {saving
              ? "Saving Attendance..."
              : `Save Attendance (${pendingCount})`}
          </button>

        </div>

      </div>
    </div>
  );
}