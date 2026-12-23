
import { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./LabReports.css";

const LabReports = () => {
  const [requests, setRequests] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [activeRequest, setActiveRequest] = useState(null);
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState("pending");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [requestResponse, reportResponse] = await Promise.all([
        api.get("/lab/staff/requests"),
        api.get("/lab/staff/reports"),
      ]);

      setRequests(requestResponse.data.requests || []);
      setCompleted(reportResponse.data.reports || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load laboratory data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openReportForm = (request) => {
    setActiveRequest(request);

    const initial = {};
    request.tests?.forEach((test) => {
      initial[test._id] = {
        result: test.result || "",
        unit: test.unit || "",
        referenceRange: test.referenceRange || "",
        remarks: test.remarks || "",
      };
    });

    setResults(initial);
  };

  const updateResult = (testId, field, value) => {
    setResults((current) => ({
      ...current,
      [testId]: {
        ...current[testId],
        [field]: value,
      },
    }));
  };

  const submitReport = async (e) => {
    e.preventDefault();

    if (!activeRequest) return;

    const testResults = activeRequest.tests.map((test) => ({
      testId: test._id,
      ...results[test._id],
    }));

    if (testResults.some((item) => !item.result?.trim())) {
      alert("Please enter a result for every requested test.");
      return;
    }

    try {
      setSaving(true);

      await api.put(
        `/lab/staff/requests/${activeRequest._id}/report`,
        { results: testResults }
      );

      alert("Laboratory report submitted successfully.");
      setActiveRequest(null);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to submit report.");
    } finally {
      setSaving(false);
    }
  };

  const pending = requests.filter(
    (request) => request.status === "processing"
  );

  return (
    <AppLayout>
      <div className="lab-reports-page">
        <div className="lab-page-heading">
          <div>
            <h1>Laboratory Reports</h1>
            <p>Enter test results and review completed reports.</p>
          </div>
          <button className="lab-refresh-btn" onClick={loadData}>
            Refresh
          </button>
        </div>

        <div className="lab-report-tabs">
          <button
            className={view === "pending" ? "active" : ""}
            onClick={() => {
              setView("pending");
              setActiveRequest(null);
            }}
          >
            Pending Reports ({pending.length})
          </button>
          <button
            className={view === "completed" ? "active" : ""}
            onClick={() => {
              setView("completed");
              setActiveRequest(null);
            }}
          >
            Completed Reports ({completed.length})
          </button>
        </div>

        {loading ? (
          <p className="lab-report-empty">Loading reports...</p>
        ) : error ? (
          <p className="lab-report-error">{error}</p>
        ) : view === "pending" ? (
          activeRequest ? (
            <form className="lab-report-form" onSubmit={submitReport}>
              <button
                type="button"
                className="lab-back-btn"
                onClick={() => setActiveRequest(null)}
              >
                ← Back to Requests
              </button>

              <h2>Enter Laboratory Results</h2>
              <p>
                Request: <strong>{activeRequest.requestNo}</strong>
              </p>
              <p>
                Patient: <strong>{activeRequest.patient?.name}</strong>
                {" "}({activeRequest.patient?.hospitalId})
              </p>

              {activeRequest.tests?.map((test) => (
                <div className="lab-test-result" key={test._id}>
                  <h3>{test.testName}</h3>

                  <label>Result *</label>
                  <input
                    required
                    value={results[test._id]?.result || ""}
                    onChange={(e) =>
                      updateResult(test._id, "result", e.target.value)
                    }
                    placeholder="Enter test result"
                  />

                  <div className="lab-result-grid">
                    <div>
                      <label>Unit</label>
                      <input
                        value={results[test._id]?.unit || ""}
                        onChange={(e) =>
                          updateResult(test._id, "unit", e.target.value)
                        }
                        placeholder="e.g. mg/dL"
                      />
                    </div>
                    <div>
                      <label>Reference Range</label>
                      <input
                        value={results[test._id]?.referenceRange || ""}
                        onChange={(e) =>
                          updateResult(test._id, "referenceRange", e.target.value)
                        }
                        placeholder="Enter reference range"
                      />
                    </div>
                  </div>

                  <label>Remarks</label>
                  <textarea
                    value={results[test._id]?.remarks || ""}
                    onChange={(e) =>
                      updateResult(test._id, "remarks", e.target.value)
                    }
                    placeholder="Optional remarks"
                    rows={2}
                  />
                </div>
              ))}

              <button
                className="lab-submit-btn"
                type="submit"
                disabled={saving}
              >
                {saving ? "Submitting..." : "Complete Laboratory Report"}
              </button>
            </form>
          ) : pending.length === 0 ? (
            <p className="lab-report-empty">
              No requests are waiting for report entry.
            </p>
          ) : (
            <div className="lab-report-list">
              {pending.map((request) => (
                <div className="lab-report-card" key={request._id}>
                  <div>
                    <h3>{request.requestNo}</h3>
                    <p>
                      {request.patient?.name} · {request.patient?.hospitalId}
                    </p>
                    <p>
                      Tests: {request.tests?.map((test) => test.testName).join(", ")}
                    </p>
                    <span className={`lab-priority ${request.priority}`}>
                      {request.priority}
                    </span>
                  </div>
                  <button
                    className="lab-action-btn"
                    onClick={() => openReportForm(request)}
                  >
                    Enter Results
                  </button>
                </div>
              ))}
            </div>
          )
        ) : completed.length === 0 ? (
          <p className="lab-report-empty">No completed reports yet.</p>
        ) : (
          <div className="lab-report-list">
            {completed.map((report) => (
              <div className="lab-report-card" key={report._id}>
                <div>
                  <h3>{report.requestNo}</h3>
                  <p>
                    {report.patient?.name} · {report.patient?.hospitalId}
                  </p>
                  {report.tests?.map((test) => (
                    <div className="lab-completed-test" key={test._id}>
                      <strong>{test.testName}:</strong> {test.result}
                      {test.unit ? ` ${test.unit}` : ""}
                      {test.referenceRange
                        ? ` (Reference: ${test.referenceRange})`
                        : ""}
                      {test.remarks ? ` — ${test.remarks}` : ""}
                    </div>
                  ))}
                </div>
                <span className="lab-status completed">Completed</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default LabReports;
