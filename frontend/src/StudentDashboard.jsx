import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import StudentAttendance from "./StudentAttendance";
import StudentTimetable from "./StudentTimetable";
import "./StudentDashboard.css";

const API = "http://127.0.0.1:8080/api";

export default function StudentDashboard({ user, onLogout }) {
  const [result, setResult] = useState(null);
  const [profile, setProfile] = useState(null);
  const [fee, setFee] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const rollNumber = user.rollNumber;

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
        throw new Error(`Unable to load ${path}`);
      }

      return response.json();
    }

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const roll = encodeURIComponent(rollNumber);

        const [resultData, profileData, feeData, paymentData] =
          await Promise.all([
            getData(`students/roll/${roll}`),
            getData(`profiles/roll/${roll}`),
            getData(`fees/roll/${roll}`),
            getData(`payments/roll/${roll}`),
          ]);

        setResult(resultData);
        setProfile(profileData);
        if (Array.isArray(feeData)) {
  setFee(
    feeData.find(
      (item) => item.academicYear === profileData?.academicYear
    ) || feeData[0] || null
  );
} else {
  setFee(feeData);
}
        setPayments(
          Array.isArray(paymentData) ? paymentData : []
        );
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

    loadDashboard();

    return () => controller.abort();
  }, [rollNumber, user.token]);

  const money = (amount) =>
    amount == null ? "Not available" : Number(amount).toLocaleString("en-IN",  {
      style: "currency",
      currency: "INR",
    });

  const subjects = [
    ["Maths", result?.maths],
    ["Physics", result?.physics],
    ["Chemistry", result?.chemistry],
    ["English", result?.english],
    ["Computer Science", result?.computerScience],
  ];

  const feePercentage =
    Number(fee?.totalFee) > 0
      ? Math.min(
          100,
          (Number(fee.paidFee) / Number(fee.totalFee)) * 100
        )
      : 0;

  function downloadReceipt(payment) {
    const doc = new jsPDF();

    const receiptNumber =
      `REC-${String(payment.id).padStart(6, "0")}`;

    doc.setFillColor(24, 45, 85);
    doc.rect(0, 0, 210, 40, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.text("StudentHub", 20, 18);

    doc.setFontSize(12);
    doc.text("Fee Payment Receipt", 20, 29);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(12);

    const details = [
      ["Receipt Number", receiptNumber],
      ["Student Name", user.fullName],
      ["Roll Number", rollNumber],
      ["Payment Date", payment.paymentDate || "-"],
      ["Payment Method", payment.paymentMethod || "-"],
      ["Transaction Ref", payment.transactionReference || "-"],
      ["Amount Paid", `INR ${Number(payment.amount).toFixed(2)}`],
    ];

    let y = 58;

    details.forEach(([label, value]) => {
      doc.setFont("helvetica", "bold");
      doc.text(label, 20, y);

      doc.setFont("helvetica", "normal");
      doc.text(String(value || "-"), 85, y);

      y += 13;
    });

    doc.line(20, y, 190, y);

    doc.setFontSize(10);
    doc.text(
      "This is a computer-generated payment record.",
      20,
      y + 15
    );

    doc.save(`${receiptNumber}.pdf`);
  }

  return (
    <div className="sd-page">

      <header className="sd-header">
        <div>
          <h2>StudentHub</h2>
          <span>Student Portal</span>
        </div>

        <button
          className="sd-logout"
          onClick={onLogout}
        >
          Logout
        </button>
      </header>

      <main className="sd-main">

        <section className="sd-welcome">
          <h1>Welcome, {user.fullName}</h1>
          <p>
            View your academic results, profile
            and college fee details.
          </p>
          <span className="sd-badge">
            Roll Number: {rollNumber}
          </span>
        </section>

        {loading && (
          <div className="sd-card">
            Loading your dashboard...
          </div>
        )}

        {error && (
          <div className="sd-error">{error}</div>
        )}

        {!loading && !error && (
          <>
            <div className="sd-stats">

              <div className="sd-card">
                <p>Total Marks</p>
                <h2>{result?.totalMarks || 0}/500</h2>
              </div>

              <div className="sd-card">
                <p>Percentage</p>
                <h2 className="sd-blue">
                  {Number(result?.percentage || 0).toFixed(2)}%
                </h2>
              </div>

              <div className="sd-card">
                <p>Academic Result</p>
                <h2 className={
                  result?.result === "PASS"
                    ? "sd-green"
                    : "sd-red"
                }>
                  {result?.result || "-"}
                </h2>
              </div>

              <div className="sd-card">
                <p>Pending Fee</p>
                <h2 className="sd-red">
                  {money(fee?.pendingFee)}
                </h2>
              </div>

            </div>

            <div className="sd-two-columns">

              <section className="sd-card">
                <h2>Student Profile</h2>

                <div className="sd-profile">

                  <div>
                    <span>Student Name</span>
                    <strong>{profile?.studentName}</strong>
                  </div>

                  <div>
                    <span>Roll Number</span>
                    <strong>{rollNumber}</strong>
                  </div>

                  <div>
                    <span>Course</span>
                    <strong>{profile?.course}</strong>
                  </div>

                  <div>
                    <span>Department</span>
                    <strong>{profile?.department}</strong>
                  </div>

                  <div>
                    <span>Studying Year</span>
                    <strong>{profile?.studyingYear}</strong>
                  </div>

                  <div>
                    <span>Semester</span>
                    <strong>{profile?.semester}</strong>
                  </div>

                  <div>
                    <span>Academic Year</span>
                    <strong>{profile?.academicYear}</strong>
                  </div>

                  <div>
                    <span>Status</span>
                    <strong className="sd-green">
                      {profile?.status}
                    </strong>
                  </div>

                  <div>
                    <span>Email</span>
                    <strong>{profile?.email || "-"}</strong>
                  </div>

                  <div>
                    <span>Phone Number</span>
                    <strong>{profile?.phoneNumber || "-"}</strong>
                  </div>

                </div>
              </section>

              <section className="sd-card">
                <h2>Academic Performance</h2>

                {subjects.map(([name, marks]) => (
                  <div className="sd-subject" key={name}>

                    <div className="sd-subject-label">
                      <span>{name}</span>
                      <strong>{marks ?? 0}/100</strong>
                    </div>

                    <div className="sd-progress">
                      <div
                        className="sd-progress-fill"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(100, Number(marks || 0))
                          )}%`,
                        }}
                      />
                    </div>

                  </div>
                ))}
              </section>

            </div>
            <StudentAttendance user={user} />
            <StudentAttendance user={user} />
<StudentTimetable user={user} />

            <section className="sd-card">
              <h2>College Fee Details</h2>

              <div className="sd-fee-grid">

                <div>
                  <span>Total Fee</span>
                  <h2>{money(fee?.totalFee)}</h2>
                </div>

                <div>
                  <span>Paid Fee</span>
                  <h2 className="sd-green">
                    {money(fee?.paidFee)}
                  </h2>
                </div>

                <div>
                  <span>Pending Fee</span>
                  <h2 className="sd-red">
                    {money(fee?.pendingFee)}
                  </h2>
                </div>

              </div>

              <div className="sd-progress">
                <div
                  className="sd-progress-fill sd-fee-fill"
                  style={{ width: `${feePercentage}%` }}
                />
              </div>

              <p>{feePercentage.toFixed(2)}% fee paid</p>

              <div className="sd-fee-footer">
                <span>
                  Due Date: {fee?.dueDate || "-"}
                </span>

                <span className="sd-badge">
                  {fee?.paymentStatus || "-"}
                </span>
              </div>

            </section>

            <section className="sd-card">
              <h2>Payment History</h2>

              <div className="sd-table-wrapper">
                <table className="sd-table">

                  <thead>
                    <tr>
                      <th>Payment ID</th>
                      <th>Date</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Reference</th>
                      <th>Receipt</th>
                    </tr>
                  </thead>

                  <tbody>
                    {payments.length === 0 ? (
                      <tr>
                        <td colSpan={6}>
                          No payment records found.
                        </td>
                      </tr>
                    ) : (
                      payments.map((payment) => (
                        <tr key={payment.id}>
                          <td>{payment.id}</td>

                          <td>
                            {payment.paymentDate
                              ?.substring(0, 10) || "-"}
                          </td>

                          <td>{money(payment.amount)}</td>

                          <td>{payment.paymentMethod}</td>

                          <td>{payment.transactionReference}</td>

                          <td>
                            <button
                              className="sd-download"
                              onClick={() =>
                                downloadReceipt(payment)
                              }
                            >
                              Download PDF
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>

                </table>
              </div>
            </section>

          </>
        )}

        <footer className="sd-footer">
          © 2026 StudentHub | Student Management Portal
        </footer>

      </main>
    </div>
  );
}