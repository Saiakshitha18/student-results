import { useEffect, useState } from "react";
import "./TimetableManagement.css";

const API = "http://localhost:8080/api/timetable";

const DAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
];

const EMPTY_FORM = {
  course: "B.Tech",
  department: "CSE",
  semester: 2,
  academicYear: "2026-2027",
  dayOfWeek: "MONDAY",
  subject: "",
  facultyName: "",
  classroom: "",
  startTime: "09:00",
  endTime: "10:00",
};

export default function TimetableManagement({
  authenticatedFetch,
  onClose,
}) {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [department, setDepartment] = useState("");
  const [semester, setSemester] = useState("");
  const [day, setDay] = useState("");
  const [course, setCourse] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [search, setSearch] = useState("");

  async function loadTimetable() {
    setLoading(true);

    try {
      const response = await authenticatedFetch(API);

      if (!response.ok) {
        throw new Error("Unable to load timetable");
      }

      setRecords(await response.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTimetable();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openCreateForm() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(record) {
    setEditingId(record.id);

    setForm({
      course: record.course,
      department: record.department,
      semester: record.semester,
      academicYear: record.academicYear,
      dayOfWeek: record.dayOfWeek,
      subject: record.subject,
      facultyName: record.facultyName,
      classroom: record.classroom,
      startTime: record.startTime,
      endTime: record.endTime,
    });

    setError("");
    setMessage("");
    setShowForm(true);
  }

  async function saveTimetable(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (form.endTime <= form.startTime) {
      setError("End time must be after start time.");
      return;
    }

    setSaving(true);

    try {
      const response = await authenticatedFetch(
        editingId ? `${API}/${editingId}` : API,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...form,
            semester: Number(form.semester),
          }),
        }
      );

      if (!response.ok) {
        if (response.status === 409) {
          throw new Error(
            "Scheduling conflict: academic group, faculty or classroom is already occupied."
          );
        }

        throw new Error(
          `Unable to save timetable (${response.status})`
        );
      }

      setMessage(
        editingId
          ? "Timetable updated successfully."
          : "Class added successfully."
      );

      setShowForm(false);
      setEditingId(null);

      await loadTimetable();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteTimetable(record) {
    if (
      !window.confirm(
        `Delete ${record.subject} on ${record.dayOfWeek}?`
      )
    ) {
      return;
    }

    setError("");
    setMessage("");
    setSaving(true);

    try {
      const response = await authenticatedFetch(
        `${API}/${record.id}`,
        { method: "DELETE" }
      );

      if (!response.ok) {
        throw new Error("Unable to delete timetable");
      }

      setMessage("Class deleted successfully.");
      await loadTimetable();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const departments = [
    ...new Set(records.map((record) => record.department)),
  ].sort();

  const courses = [
    ...new Set(records.map((record) => record.course)),
  ].sort();

  const academicYears = [
    ...new Set(records.map((record) => record.academicYear)),
  ].sort();

  const facultyCount = new Set(
    records.map((record) => record.facultyName)
  ).size;

  const filteredRecords = records.filter((record) => {
    const matchesDepartment =
      !department || record.department === department;

    const matchesSemester =
      !semester || String(record.semester) === semester;

    const matchesDay =
      !day || record.dayOfWeek === day;

    const matchesCourse =
      !course || record.course === course;

    const matchesYear =
      !academicYear || record.academicYear === academicYear;

    const matchesSearch = [
      record.subject,
      record.facultyName,
      record.classroom,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    return (
      matchesDepartment &&
      matchesSemester &&
      matchesDay &&
      matchesCourse &&
      matchesYear &&
      matchesSearch
    );
  });

  return (
    <div className="tm-overlay">
      <div className="tm-modal">
        <div className="tm-header">
          <div>
            <h2>Timetable Management</h2>
            <p>Manage weekly class schedules</p>
          </div>

          <button
            className="tm-close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="tm-content">
          {error && (
            <div className="tm-error">{error}</div>
          )}

          {message && (
            <div className="tm-success">{message}</div>
          )}

          <div className="tm-stats">
            <div className="tm-stat">
              <span>Total Classes</span>
              <strong>{records.length}</strong>
            </div>

            <div className="tm-stat">
              <span>Departments</span>
              <strong>{departments.length}</strong>
            </div>

            <div className="tm-stat">
              <span>Faculty Members</span>
              <strong>{facultyCount}</strong>
            </div>
          </div>

          <div className="tm-toolbar">
            <h3>Weekly Schedule</h3>

            <button
              className="tm-primary"
              onClick={openCreateForm}
              disabled={saving}
            >
              + Add Class
            </button>
          </div>

          {showForm && (
            <form
              className="tm-form"
              onSubmit={saveTimetable}
            >
              <h3>
                {editingId ? "Edit Class" : "Add New Class"}
              </h3>

              <div className="tm-form-grid">
                <label>
                  Course
                  <input
                    name="course"
                    value={form.course}
                    onChange={handleChange}
                    maxLength={50}
                    required
                  />
                </label>

                <label>
                  Department
                  <select
                    name="department"
                    value={form.department}
                    onChange={handleChange}
                    required
                  >
                    {[
                      ...new Set([
                        "CSE",
                        "ECE",
                        "IT",
                        "Civil",
                        "Mechanical",
                        ...departments,
                        form.department,
                      ]),
                    ].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Semester
                  <select
                    name="semester"
                    value={form.semester}
                    onChange={handleChange}
                  >
                    {Array.from(
                      { length: 12 },
                      (_, index) => index + 1
                    ).map((item) => (
                      <option key={item} value={item}>
                        Semester {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Academic Year
                  <input
                    name="academicYear"
                    value={form.academicYear}
                    onChange={handleChange}
                    maxLength={20}
                    required
                  />
                </label>

                <label>
                  Day
                  <select
                    name="dayOfWeek"
                    value={form.dayOfWeek}
                    onChange={handleChange}
                  >
                    {DAYS.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Subject
                  <input
                    name="subject"
                    value={form.subject}
                    onChange={handleChange}
                    placeholder="Enter subject"
                    maxLength={100}
                    required
                  />
                </label>

                <label>
                  Faculty Name
                  <input
                    name="facultyName"
                    value={form.facultyName}
                    onChange={handleChange}
                    placeholder="Enter faculty name"
                    maxLength={100}
                    required
                  />
                </label>

                <label>
                  Classroom
                  <input
                    name="classroom"
                    value={form.classroom}
                    onChange={handleChange}
                    placeholder="Room 101"
                    maxLength={50}
                    required
                  />
                </label>

                <label>
                  Start Time
                  <input
                    type="time"
                    name="startTime"
                    value={form.startTime}
                    onChange={handleChange}
                    step="1"
                    required
                  />
                </label>

                <label>
                  End Time
                  <input
                    type="time"
                    name="endTime"
                    value={form.endTime}
                    onChange={handleChange}
                    step="1"
                    required
                  />
                </label>
              </div>

              <div className="tm-form-actions">
                <button
                  type="button"
                  className="tm-secondary"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="tm-primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Class"
                    : "Save Class"}
                </button>
              </div>
            </form>
          )}

          <div className="tm-filters">
            <select
              value={course}
              onChange={(e) => setCourse(e.target.value)}
            >
              <option value="">All Courses</option>
              {courses.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <select
              value={department}
              onChange={(e) =>
                setDepartment(e.target.value)
              }
            >
              <option value="">All Departments</option>
              {departments.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <select
              value={semester}
              onChange={(e) =>
                setSemester(e.target.value)
              }
            >
              <option value="">All Semesters</option>
              {Array.from(
                { length: 12 },
                (_, index) => index + 1
              ).map((item) => (
                <option key={item} value={item}>
                  Semester {item}
                </option>
              ))}
            </select>

            <select
              value={academicYear}
              onChange={(e) =>
                setAcademicYear(e.target.value)
              }
            >
              <option value="">All Academic Years</option>
              {academicYears.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <select
              value={day}
              onChange={(e) => setDay(e.target.value)}
            >
              <option value="">All Days</option>
              {DAYS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <input
              placeholder="Search subject, faculty, room..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <p className="tm-record-count">
            Showing {filteredRecords.length} of{" "}
            {records.length} classes
          </p>

          {loading ? (
            <p className="tm-empty">Loading timetable...</p>
          ) : filteredRecords.length === 0 ? (
            <p className="tm-empty">
              No timetable records found.
            </p>
          ) : (
            <div className="tm-table-wrapper">
              <table className="tm-table">
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>Course</th>
                    <th>Department</th>
                    <th>Semester</th>
                    <th>Academic Year</th>
                    <th>Subject</th>
                    <th>Faculty</th>
                    <th>Classroom</th>
                    <th>Time</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRecords.map((record) => (
                    <tr key={record.id}>
                      <td>
                        <span className="tm-day">
                          {record.dayOfWeek}
                        </span>
                      </td>
                      <td>{record.course}</td>
                      <td>{record.department}</td>
                      <td>{record.semester}</td>
                      <td>{record.academicYear}</td>
                      <td>
                        <strong>{record.subject}</strong>
                      </td>
                      <td>{record.facultyName}</td>
                      <td>{record.classroom}</td>
                      <td className="tm-time">
                        {record.startTime.slice(0, 5)}
                        {" - "}
                        {record.endTime.slice(0, 5)}
                      </td>
                      <td>
                        <div className="tm-row-actions">
                          <button
                            className="tm-edit"
                            onClick={() =>
                              openEditForm(record)
                            }
                            disabled={saving}
                          >
                            Edit
                          </button>

                          <button
                            className="tm-delete"
                            onClick={() =>
                              deleteTimetable(record)
                            }
                            disabled={saving}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}