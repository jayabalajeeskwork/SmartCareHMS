
import { useEffect, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./DoctorLabRequests.css";

export default function DoctorLabRequests() {
  const [appointments, setAppointments] = useState([]);
  const [requests, setRequests] = useState([]);
  const [availableTests, setAvailableTests] = useState([]);

  const [appointmentId, setAppointmentId] = useState("");
  const [tests, setTests] = useState([]);
  const [priority, setPriority] = useState("normal");
  const [clinicalIndication, setClinicalIndication] = useState("");

  const [loading, setLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load doctor appointments and laboratory requests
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

      const eligibleAppointments = appointmentData.filter(
        (item) =>
          ["in_consultation", "completed"].includes(item.status)
      );

      setAppointments(eligibleAppointments);
      setRequests(requestRes.data.requests || []);

      // Clear an appointment selection if it is no longer eligible.
      setAppointmentId((currentId) => {
        if (
          currentId &&
          !eligibleAppointments.some(
            (item) => String(item._id) === String(currentId)
          )
        ) {
          return "";
        }

        return currentId;
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load laboratory information"
      );
    } finally {
      setLoading(false);
    }
  };

  // Load active laboratory test catalog
  const loadLabTests = async () => {
    try {
      setCatalogLoading(true);

      const response = await api.get("/lab-tests", {
        params: { status: "active" }
      });

      setAvailableTests(response.data.tests || []);
    } catch (err) {
      setAvailableTests([]);

      setError(
        err.response?.data?.message ||
        "Unable to load active laboratory tests"
      );
    } finally {
      setCatalogLoading(false);
    }
  };

  const refreshData = async () => {
    await Promise.all([
      loadData(),
      loadLabTests()
    ]);
  };

  useEffect(() => {
    refreshData();
  }, []);

  // Select or deselect a laboratory test
  const toggleTest = (testName) => {
    setTests((previous) =>
      previous.includes(testName)
        ? previous.filter((item) => item !== testName)
        : [...previous, testName]
    );
  };

  // Calculate selected catalog test prices
  const selectedTotal = availableTests
    .filter((test) => tests.includes(test.testName))
    .reduce(
      (total, test) => total + Number(test.price || 0),
      0
    );

  // Create laboratory request
  const submitRequest = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!appointmentId) {
      setError("Please select an appointment.");
      return;
    }

    if (tests.length === 0) {
      setError("Please select at least one laboratory test.");
      return;
    }

    // Verify that the selected appointment exists in the loaded list.
    const selectedAppointment = appointments.find(
      (item) => String(item._id) === String(appointmentId)
    );

    if (!selectedAppointment) {
      setError(
        "Selected appointment is invalid. Please refresh and select again."
      );
      return;
    }

    try {
      setSaving(true);

      const payload = {
        appointmentId: selectedAppointment._id,
        tests,
        priority,
        clinicalIndication: clinicalIndication.trim()
      };

      const response = await api.post(
        "/lab/doctor/requests",
        payload
      );

      setMessage(
        response.data.message ||
        "Laboratory request created successfully."
      );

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
            <p>
              Create and monitor laboratory requests for your patients.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshData}
            disabled={loading || catalogLoading || saving}
          >
            Refresh
          </button>
        </div>

        {message && (
          <div className="lab-success">
            {message}
          </div>
        )}

        {error && (
          <div className="lab-error">
            {error}
          </div>
        )}

        <form
          className="lab-request-form"
          onSubmit={submitRequest}
        >
          <h2>Create Laboratory Request</h2>

          <label htmlFor="lab-appointment">
            Appointment *
          </label>

          <select
            id="lab-appointment"
            value={appointmentId}
            onChange={(e) => setAppointmentId(e.target.value)}
            required
          >
            <option value="">
              Select appointment
            </option>

            {appointments.map((item) => (
              <option
                key={item._id}
                value={item._id}
              >
                {item.appointmentNo} - {item.patient?.name} (
                {item.patient?.hospitalId})
              </option>
            ))}
          </select>

          {appointments.length === 0 && !loading && (
            <p className="lab-catalog-empty">
              No eligible appointments available.
            </p>
          )}

          <label>
            Select Laboratory Tests *
          </label>

          {catalogLoading ? (
            <p>Loading available laboratory tests...</p>
          ) : availableTests.length === 0 ? (
            <div className="lab-catalog-empty">
              No active laboratory tests are available.
              Please contact the administrator.
            </div>
          ) : (
            <div className="lab-test-options">
              {availableTests.map((test) => (
                <label
                  key={test._id}
                  className={`lab-test-option ${
                    tests.includes(test.testName)
                      ? "selected"
                      : ""
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={tests.includes(test.testName)}
                    onChange={() => toggleTest(test.testName)}
                  />

                  <span className="lab-test-name">
                    {test.testName}

                    {test.description && (
                      <small>{test.description}</small>
                    )}
                  </span>

                  <strong>
                    ₹{Number(test.price || 0).toFixed(2)}
                  </strong>
                </label>
              ))}
            </div>
          )}

          {tests.length > 0 && (
            <div className="lab-selected-summary">
              <span>
                Selected Tests: <strong>{tests.length}</strong>
              </span>

              <span>
                Catalog Price Total:{" "}
                <strong>
                  ₹{selectedTotal.toFixed(2)}
                </strong>
              </span>
            </div>
          )}

          <label htmlFor="lab-priority">
            Priority
          </label>

          <select
            id="lab-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="normal">Normal</option>
            <option value="urgent">Urgent</option>
          </select>

          <label htmlFor="lab-indication">
            Clinical Indication
          </label>

          <textarea
            id="lab-indication"
            value={clinicalIndication}
            onChange={(e) =>
              setClinicalIndication(e.target.value)
            }
            placeholder="Enter relevant information for the laboratory..."
            rows={3}
          />

          <button
            type="submit"
            disabled={
              saving ||
              loading ||
              catalogLoading ||
              availableTests.length === 0 ||
              appointments.length === 0
            }
          >
            {saving
              ? "Submitting..."
              : "Create Lab Request"}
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
                        <small>
                          {request.patient?.hospitalId}
                        </small>
                      </td>

                      <td>
                        {request.tests
                          .map((test) => test.testName)
                          .join(", ")}
                      </td>

                      <td>{request.priority}</td>

                      <td>
                        <span
                          className={`lab-status ${request.status}`}
                        >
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
