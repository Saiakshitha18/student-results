import { useEffect, useState } from "react";
import "./StudentTimetable.css";

const API = "http://localhost:8080/api";

const DAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

const COLORS = [
  "#2563eb",
  "#16a34a",
  "#9333ea",
  "#ea580c",
  "#0891b2",
  "#db2777",
];

function getToday() {
  return DAYS[(new Date().getDay() + 6) % 7];
}

function formatTime(time) {
  const [hour, minute] = time.split(":").map(Number);

  return `${hour % 12 || 12}:${String(minute).padStart(
    2,
    "0"
  )} ${hour >= 12 ? "PM" : "AM"}`;
}

export default function StudentTimetable({ user }) {
  const [records, setRecords] = useState([]);
  const [selectedDay, setSelectedDay] = useState(getToday);
  const [view, setView] = useState("daily");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = getToday();

  useEffect(() => {
    const controller = new AbortController();

    async function loadTimetable() {
      setLoading(true);
      setError("");

      try {
        const token =
          sessionStorage.getItem("token") || user.token;

        const response = await fetch(
          `${API}/timetable/roll/${encodeURIComponent(
            user.rollNumber
          )}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            `Unable to load timetable (${response.status})`
          );
        }

        setRecords(await response.json());
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTimetable();

    return () => controller.abort();
  }, [user.rollNumber, user.token]);

  const todayClasses = records.filter(
    (record) => record.dayOfWeek === today
  );

  const selectedClasses = records.filter(
    (record) => record.dayOfWeek === selectedDay
  );

  const subjectCount = new Set(
    records.map((record) => record.subject)
  ).size;

  function renderClasses(classes) {
    if (classes.length === 0) {
      return (
        <div className="st-empty">
          <span>📚</span>
          <h4>No classes scheduled</h4>
          <p>There are no classes for this day.</p>
        </div>
      );
    }

    return classes.map((record, index) => (
      <div
        className="st-class"
        key={record.id}
        style={{
          borderLeftColor: COLORS[index % COLORS.length],
        }}
      >
        <div className="st-class-time">
          {formatTime(record.startTime)}
          <span>to</span>
          {formatTime(record.endTime)}
        </div>

        <div className="st-class-details">
          <h4>{record.subject}</h4>
          <p>Faculty: {record.facultyName}</p>
          <p>Classroom: {record.classroom}</p>
        </div>

        <span className="st-room">
          {record.classroom}
        </span>
      </div>
    ));
  }

  return (
    <section className="st-card">
      <div className="st-header">
        <div>
          <h2>My Class Timetable</h2>
          <p>View your daily and weekly class schedule</p>
        </div>

        <span className="st-today">
          Today: {today}
        </span>
      </div>

      {loading ? (
        <p>Loading timetable...</p>
      ) : error ? (
        <div className="st-error">{error}</div>
      ) : (
        <>
          <div className="st-stats">
            <div className="st-stat">
              <span>Today's Classes</span>
              <strong>{todayClasses.length}</strong>
            </div>

            <div className="st-stat">
              <span>Weekly Classes</span>
              <strong>{records.length}</strong>
            </div>

            <div className="st-stat">
              <span>Total Subjects</span>
              <strong>{subjectCount}</strong>
            </div>
          </div>

          {records.length > 0 && (
            <div className="st-profile">
              {records[0].course} |{" "}
              {records[0].department} | Semester{" "}
              {records[0].semester} |{" "}
              {records[0].academicYear}
            </div>
          )}

          <div className="st-view-buttons">
            <button
              className={view === "daily" ? "active" : ""}
              onClick={() => setView("daily")}
            >
              Daily View
            </button>

            <button
              className={view === "weekly" ? "active" : ""}
              onClick={() => setView("weekly")}
            >
              Weekly View
            </button>

            <button
              onClick={() => {
                setSelectedDay(today);
                setView("daily");
              }}
            >
              Today
            </button>
          </div>

          {view === "daily" ? (
            <>
              <div className="st-days">
                {DAYS.map((day) => (
                  <button
                    key={day}
                    className={
                      selectedDay === day ? "active" : ""
                    }
                    onClick={() => setSelectedDay(day)}
                  >
                    {day.slice(0, 3)}
                    <small>
                      {
                        records.filter(
                          (record) =>
                            record.dayOfWeek === day
                        ).length
                      }{" "}
                      classes
                    </small>
                  </button>
                ))}
              </div>

              <h3 className="st-day-title">
                {selectedDay}
              </h3>

              {renderClasses(selectedClasses)}
            </>
          ) : (
            <div className="st-weekly">
              {DAYS.map((day) => (
                <div className="st-week-day" key={day}>
                  <h3 className="st-day-title">{day}</h3>

                  {renderClasses(
                    records.filter(
                      (record) => record.dayOfWeek === day
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}