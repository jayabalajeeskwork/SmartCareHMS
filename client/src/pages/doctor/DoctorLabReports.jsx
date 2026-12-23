
import { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./DoctorLabReports.css";

const DoctorLabReports = () => {
  const [reports, setReports] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/lab/doctor/reports");
      setReports(response.data.reports || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load laboratory reports."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const filteredReports = reports.filter((report) => {
    const patient = report.patient || {};

    const text = [
      report.requestNo,
      patient.name,
      patient.hospitalId,
      ...((report.tests || []).map((test) => test.testName)),
    ]
      .join(" ")
      .toLowerCase();

    return text.includes(search.toLowerCase());
  });

  return (
    <AppLayout>
      <div className="doctor-lab-reports">
        <div className="doctor-lab-heading">
          <div>
            <h1>Laboratory Reports</h1>
            <p>Review completed laboratory reports for your patients.</p>
          </div>

          <button onClick={loadReports}>Refresh</button>
        </div>

        <div className="doctor-lab-summary">
          <span>Completed Reports</span>
          <strong>{reports.length}</strong>
        </div>

        <div className="doctor-lab-search">
          <input
            type="text"
            placeholder="Search request ID, patient or test..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p className="doctor-lab-message">Loading reports...</p>
        ) : error ? (
          <p className="doctor-lab-error">{error}</p>
        ) : filteredReports.length === 0 ? (
          <p className="doctor-lab-message">
            No completed laboratory reports found.
          </p>
        ) : (
          <div className="doctor-lab-list">
            {filteredReports.map((report) => (
              <div className="doctor-lab-card" key={report._id}>
                <div className="doctor-lab-card-header">
                  <div>
                    <h2>{report.requestNo}</h2>
                    <p>
                      <strong>{report.patient?.name || "Patient"}</strong>
                      {" · "}
                      {report.patient?.hospitalId || "No patient ID"}
                    </p>
                  </div>

                  <span className="doctor-lab-completed">
                    Completed
                  </span>
                </div>

                <div className="doctor-lab-tests">
                  {report.tests?.map((test) => (
                    <div className="doctor-lab-test" key={test._id}>
                      <h3>{test.testName}</h3>

                      <div className="doctor-lab-result-grid">
                        <div>
                          <span>Result</span>
                          <strong>{test.result || "Not entered"}</strong>
                        </div>

                        <div>
                          <span>Unit</span>
                          <strong>{test.unit || "N/A"}</strong>
                        </div>

                        <div>
                          <span>Reference Range</span>
                          <strong>{test.referenceRange || "N/A"}</strong>
                        </div>
                      </div>

                      {test.remarks && (
                        <p className="doctor-lab-remarks">
                          <strong>Remarks:</strong> {test.remarks}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <p className="doctor-lab-note">
                  Review the results in the context of the patient's clinical
                  assessment.
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default DoctorLabReports;
