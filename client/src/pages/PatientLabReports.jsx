
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CalendarDays,
  FileText,
  FlaskConical,
  RefreshCw,
  UserRound
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "./PatientLabReports.css";

function PatientLabReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/patient-portal/lab-reports");
      setReports(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your lab reports."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  return (
    <AppLayout>
      <div className="patient-lab-page">
        <div className="patient-lab-header">
          <div>
            <span className="patient-lab-eyebrow">PATIENT PORTAL</span>
            <h1>My Lab Reports</h1>
            <p>View your completed laboratory tests and results.</p>
          </div>

          <button
            type="button"
            className="patient-lab-refresh"
            onClick={fetchReports}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div className="patient-lab-summary">
          <div className="patient-lab-summary-icon">
            <FlaskConical size={23} />
          </div>
          <div>
            <span>Completed Reports</span>
            <strong>{reports.length}</strong>
          </div>
        </div>

        {error && (
          <div className="patient-lab-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="patient-lab-message">
            Loading your lab reports...
          </div>
        ) : reports.length === 0 ? (
          <div className="patient-lab-empty">
            <div className="patient-lab-empty-icon">
              <FileText size={30} />
            </div>
            <h3>No completed lab reports</h3>
            <p>
              Your completed laboratory reports will appear here.
            </p>
          </div>
        ) : (
          <div className="patient-lab-list">
            {reports.map((report) => (
              <article
                className="patient-lab-card"
                key={report._id}
              >
                <div className="patient-lab-card-header">
                  <div className="patient-lab-request">
                    <div className="patient-lab-request-icon">
                      <FlaskConical size={19} />
                    </div>
                    <div>
                      <h3>{report.requestNo || "Lab Report"}</h3>
                      <span>
                        Appointment: {report.appointment?.appointmentNo || "—"}
                      </span>
                    </div>
                  </div>

                  <span className="patient-lab-status">
                    Completed
                  </span>
                </div>

                <div className="patient-lab-metadata">
                  <div>
                    <UserRound size={16} />
                    <span>
                      {report.doctor?.name || "Doctor not available"}
                    </span>
                  </div>

                  <div>
                    <CalendarDays size={16} />
                    <span>
                      Completed: {formatDate(report.completedAt)}
                    </span>
                  </div>

                  <div>
                    <Activity size={16} />
                    <span>
                      Priority: {report.priority || "Normal"}
                    </span>
                  </div>
                </div>

                {report.clinicalIndication && (
                  <div className="patient-lab-indication">
                    <strong>Clinical Indication</strong>
                    <p>{report.clinicalIndication}</p>
                  </div>
                )}

                <div className="patient-lab-tests">
                  <h4>Test Results</h4>

                  {(report.tests || []).length === 0 ? (
                    <p className="patient-lab-no-tests">
                      No test details available.
                    </p>
                  ) : (
                    <div className="patient-lab-table-wrapper">
                      <table className="patient-lab-table">
                        <thead>
                          <tr>
                            <th>Test Name</th>
                            <th>Result</th>
                            <th>Unit</th>
                            <th>Reference Range</th>
                            <th>Remarks</th>
                          </tr>
                        </thead>

                        <tbody>
                          {report.tests.map((test, index) => (
                            <tr key={test._id || index}>
                              <td data-label="Test Name">
                                {test.testName || "—"}
                              </td>
                              <td data-label="Result">
                                <strong>{test.result || "—"}</strong>
                              </td>
                              <td data-label="Unit">
                                {test.unit || "—"}
                              </td>
                              <td data-label="Reference Range">
                                {test.referenceRange || "—"}
                              </td>
                              <td data-label="Remarks">
                                {test.remarks || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default PatientLabReports;
