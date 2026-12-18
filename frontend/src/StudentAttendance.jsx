import { useEffect, useState } from "react";
import "./StudentAttendance.css";

const API = "http://127.0.0.1:8080/api";

export default function StudentAttendance({ user }) {
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [subject, setSubject] = useState("ALL");
  const [month, setMonth] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function getData(path) {
      const response = await fetch(`${API}/${path}`, {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
        signal: controller.signal,
      });

      if (response.status === 401) {
        throw new Error("Session expired. Please login again.");
      }

      if (response.status === 403) {
        throw new Error("Access denied.");
      }

      if (!response.ok) {
        throw new Error("Unable to load attendance.");
      }

      return response.json();
    }

    async function loadAttendance() {
      setLoading(true);
      setError("");
      setSummary(null);
      setRecords([]);

      try {
        const roll = encodeURIComponent(user.rollNumber);

        const [summaryData, attendanceData] =
          await Promise.all([
            getData(`attendance/summary/roll/${roll}`),
            getData(`attendance/roll/${roll}`),
          ]);

        if (!controller.signal.aborted) {
          setSummary(summaryData);
          setRecords(attendanceData);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAttendance();

    return () => controller.abort();
  }, [user.rollNumber, user.token]);

  const subjects = [
    ...new Set(records.map((record) => record.subject)),
  ].sort();

  const subjectSummary = subjects.map((name) => {
    const items = records.filter(
      (record) => record.subject === name
    );

    const present = items.filter(
      (record) => record.status === "PRESENT"
    ).length;

    return {
      name,
      total: items.length,
      present,
      percentage: (present / items.length) * 100,
    };
  });

  const filteredRecords = records.filter((record) => {
    const matchesSubject =
      subject === "ALL" || record.subject === subject;

    const matchesMonth =
      !month || record.attendanceDate.startsWith(month);

    return matchesSubject && matchesMonth;
  });

  const percentage = Number(
    summary?.attendancePercentage || 0
  );

  const good = summary?.attendanceStatus === "GOOD";

  const noRecords =
    summary?.attendanceStatus === "NO_RECORDS";

  if (loading) {
    return (
      <section className="sa-card">
        Loading your attendance...
      </section>
    );
  }

  if (error) {
    return (
      <section className="sa-card">
        <h2>My Attendance</h2>
        <p className="sa-error">{error}</p>
      </section>
    );
  }

  return (
    <section className="sa-card">

      <div className="sa-header">
        <div>
          <span className="sa-eyebrow">
            ATTENDANCE OVERVIEW
          </span>

          <h2>My Attendance</h2>

          <p>Track your classroom attendance.</p>
        </div>

        <span
          className={`sa-badge ${
            noRecords ? "neutral" : good ? "present" : "absent"
          }`}
        >
          {noRecords
            ? "No Records"
            : good
            ? "Good Attendance"
            : "Low Attendance"}
        </span>
      </div>

      <div className="sa-overall">

        <p>Overall Attendance</p>

        <h1
          className={
            noRecords
              ? "sa-neutral"
              : good
              ? "sa-green"
              : "sa-red"
          }
        >
          {percentage.toFixed(2)}%
        </h1>

        <div className="sa-progress">
          <div
            style={{
              width: `${percentage}%`,
              background: good ? "#16a34a" : "#dc2626",
            }}
          />
        </div>

        <p>
          {noRecords
            ? "No attendance has been recorded yet."
            : good
            ? "You meet the 75% attendance requirement."
            : "Your attendance is below the 75% requirement."}
        </p>

      </div>

      <div className="sa-stats">

        {[
          ["Total Classes", summary?.totalClasses, "sa-blue"],
          ["Present", summary?.present, "sa-green"],
          ["Absent", summary?.absent, "sa-red"],
          ["Leave", summary?.leave, "sa-orange"],
        ].map(([label, value, color]) => (
          <div className="sa-stat" key={label}>
            <span>{label}</span>
            <h2 className={color}>{value ?? 0}</h2>
          </div>
        ))}

      </div>

      <h3>Subject-wise Attendance</h3>

      {subjectSummary.length === 0 && (
        <p>No subject attendance available.</p>
      )}

      {subjectSummary.map((item) => (
        <div className="sa-subject" key={item.name}>

          <div className="sa-subject-label">
            <strong>{item.name}</strong>

            <span>
              {item.present}/{item.total} classes
              {" — "}
              {item.percentage.toFixed(2)}%
            </span>
          </div>

          <div className="sa-progress">
            <div
              style={{
                width: `${item.percentage}%`,
                background:
                  item.percentage >= 75
                    ? "#16a34a"
                    : "#dc2626",
              }}
            />
          </div>

        </div>
      ))}

      <div className="sa-history-header">
        <h3>Attendance History</h3>

        <div className="sa-filters">

          <label>
            Subject
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              <option value="ALL">All Subjects</option>

              {subjects.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Month
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </label>

          <button
            onClick={() => {
              setSubject("ALL");
              setMonth("");
            }}
          >
            Clear Filters
          </button>

        </div>
      </div>

      <div className="sa-table-wrapper">

        <table className="sa-table">

          <thead>
            <tr>
              <th>Date</th>
              <th>Subject</th>
              <th>Status</th>
              <th>Remarks</th>
            </tr>
          </thead>

          <tbody>

            {filteredRecords.map((record) => (
              <tr key={record.id}>

                <td>
                  {record.attendanceDate
                    .split("-")
                    .reverse()
                    .join("-")}
                </td>

                <td>{record.subject}</td>

                <td>
                  <span
                    className={`sa-badge ${
                      record.status.toLowerCase()
                    }`}
                  >
                    {record.status}
                  </span>
                </td>

                <td>{record.remarks || "-"}</td>

              </tr>
            ))}

            {filteredRecords.length === 0 && (
              <tr>
                <td colSpan={4}>
                  No attendance records found.
                </td>
              </tr>
            )}

          </tbody>

        </table>

      </div>

      <p className="sa-record-count">
        Showing {filteredRecords.length} of {records.length} records
      </p>

    </section>
  );
}