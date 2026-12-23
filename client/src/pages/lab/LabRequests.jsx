
import { useCallback, useEffect, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./LabRequests.css";

const LabRequests = () => {
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/lab/staff/requests");
      setRequests(response.data.requests || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load lab requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const updateStatus = async (id, nextStatus) => {
    try {
      await api.patch(`/lab/staff/requests/${id}/status`, {
        status: nextStatus,
      });
      await loadRequests();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update request.");
    }
  };

  const filteredRequests = requests.filter((request) => {
    const patient = request.patient || {};
    const searchText = [
      request.requestNo,
      patient.name,
      patient.hospitalId,
      patient.mobile,
    ].join(" ").toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());
    const matchesStatus =
      status === "all" || request.status === status;

    return matchesSearch && matchesStatus;
  });

  const count = (value) =>
    requests.filter((item) => item.status === value).length;

  return (
    <AppLayout>
      <div className="lab-requests-page">
        <div className="lab-page-heading">
          <div>
            <h1>Laboratory Requests</h1>
            <p>Manage patient samples and laboratory processing.</p>
          </div>
          <button className="lab-refresh-btn" onClick={loadRequests}>
            Refresh
          </button>
        </div>

        <div className="lab-request-stats">
          <div><span>Total Requests</span><strong>{requests.length}</strong></div>
          <div><span>Requested</span><strong>{count("requested")}</strong></div>
          <div><span>Sample Collected</span><strong>{count("sample_collected")}</strong></div>
          <div><span>Processing</span><strong>{count("processing")}</strong></div>
          <div><span>Completed</span><strong>{count("completed")}</strong></div>
        </div>

        <div className="lab-request-panel">
          <div className="lab-request-toolbar">
            <input
              placeholder="Search request, patient or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="requested">Requested</option>
              <option value="sample_collected">Sample Collected</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {loading ? (
            <p className="lab-empty">Loading laboratory requests...</p>
          ) : error ? (
            <p className="lab-error">{error}</p>
          ) : filteredRequests.length === 0 ? (
            <p className="lab-empty">No laboratory requests found.</p>
          ) : (
            <div className="lab-table-wrapper">
              <table className="lab-request-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Patient</th>
                    <th>Tests</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((request) => (
                    <tr key={request._id}>
                      <td>{request.requestNo}</td>
                      <td>
                        <strong>{request.patient?.name || "Patient"}</strong>
                        <small>{request.patient?.hospitalId}</small>
                      </td>
                      <td>
                        {request.tests?.map((test) => test.testName).join(", ")}
                      </td>
                      <td>
                        <span className={`lab-priority ${request.priority}`}>
                          {request.priority}
                        </span>
                      </td>
                      <td>
                        <span className={`lab-status ${request.status}`}>
                          {request.status?.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td>
                        {request.status === "requested" && (
                          <button
                            className="lab-action-btn"
                            onClick={() =>
                              updateStatus(request._id, "sample_collected")
                            }
                          >
                            Collect Sample
                          </button>
                        )}

                        {request.status === "sample_collected" && (
                          <button
                            className="lab-action-btn"
                            onClick={() =>
                              updateStatus(request._id, "processing")
                            }
                          >
                            Start Processing
                          </button>
                        )}

                        {request.status === "processing" && (
                          <span className="lab-next-step">
                            Enter report
                          </span>
                        )}

                        {request.status === "completed" && (
                          <span className="lab-done">Completed</span>
                        )}

                        {request.status === "cancelled" && (
                          <span className="lab-next-step">Cancelled</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
};

export default LabRequests;
