
import { useEffect, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./DoctorLabRequests.css";

const availableTests = [
  "Complete Blood Count (CBC)",
  "Fasting Blood Sugar",
  "Postprandial Blood Sugar",
  "Random Blood Sugar",
  "Lipid Profile",
  "Liver Function Test",
  "Kidney Function Test",
  "Thyroid Profile",
  "Urine Routine",
  "HbA1c",
  "Electrolytes"
];

export default function DoctorLabRequests() {
  const [appointments, setAppointments] = useState([]);
  const [requests, setRequests] = useState([]);
  const [appointmentId, setAppointmentId] = useState("");
  const [tests, setTests] = useState([]);
  const [priority, setPriority] = useState("normal");
  const [clinicalIndication, setClinicalIndication] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [appointmentRes, requestRes] = await Promise.all([
        api.get("/doctor/appointments"),
        api.get("/lab/doctor/requests")
      ]);

      const appointmentData =
        appointmentRes.data.appointments || [];

      setAppointments(
        appointmentData.filter((item) =>
          ["in_consultation", "completed"].includes(item.status)
        )
      );

      setRequests(requestRes.data.requests || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load laboratory information"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleTest = (test) => {
    setTests((previous) =>
      previous.includes(test)
        ? previous.filter((item) => item !== test)
        : [...previous, test]
    );
  };

  const submitRequest = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!appointmentId || tests.length === 0) {
      setError("Select an appointment and at least one test.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.post("/lab/doctor/requests", {
        appointmentId,
        tests,
        priority,
        clinicalIndication
      });

      setMessage(response.data.message);
      setAppointmentId("");
      setTests([]);
      setPriority("normal");
      setClinicalIndication("");

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create laboratory request"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="doctor-lab-page">
        <div className="doctor-lab-header">
          <div>
            <h1>Laboratory Requests</h1>
            <p>Create and monitor laboratory requests for your patients.</p>
          </div>

          <button onClick={loadData} disabled={loading}>
            Refresh
          </button>
        </div>

        {message && <div className="lab-success">{message}</div>}
        {error && <div className="lab-error">{error}</div>}

        <form className="lab-request-form" onSubmit={submitRequest}>
          <h2>Create Laboratory Request</h2>

          <label>Appointment *</label>
          <select
            value={appointmentId}
            onChange={(e) => setAppointmentId(e.target.value)}
            required
          >
            <option value="">Select appointment</option>

            {appointments.map((item) => (
              <option key={item._id} value={item._id}>
                {item.appointmentNo} - {item.patient?.name} (
                {item.patient?.hospitalId})
              </option>
            ))}
          </select>

          <label>Select Laboratory Tests *</label>

          <div className="lab-test-options">
            {availableTests.map((test) => (
              <label key={test} className="lab-test-option">
                <input
                  type="checkbox"
                  checked={tests.includes(test)}
                  onChange={() => toggleTest(test)}
                />
                <span>{test}</span>
              </label>
            ))}
          </div>

          <label>Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="normal">Normal</option>
            <option value="urgent">Urgent</option>
          </select>

          <label>Clinical Indication</label>
          <textarea
            value={clinicalIndication}
            onChange={(e) => setClinicalIndication(e.target.value)}
            placeholder="Enter relevant information for the laboratory..."
            rows={3}
          />

          <button type="submit" disabled={saving}>
            {saving ? "Submitting..." : "Create Lab Request"}
          </button>
        </form>

        <div className="doctor-lab-list">
          <h2>My Laboratory Requests</h2>

          {loading ? (
            <p>Loading requests...</p>
          ) : requests.length === 0 ? (
            <p>No laboratory requests found.</p>
          ) : (
            <div className="lab-table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Patient</th>
                    <th>Tests</th>
                    <th>Priority</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {requests.map((request) => (
                    <tr key={request._id}>
                      <td>{request.requestNo}</td>
                      <td>
                        {request.patient?.name}
                        <small>{request.patient?.hospitalId}</small>
                      </td>
                      <td>
                        {request.tests
                          .map((test) => test.testName)
                          .join(", ")}
                      </td>
                      <td>{request.priority}</td>
                      <td>
                        <span className={`lab-status ${request.status}`}>
                          {request.status.replaceAll("_", " ")}
                        </span>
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
}
