
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./DoctorAppointments.css";

export default function DoctorAppointments() {
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadAppointments = async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};

      if (date) params.date = date;
      if (status) params.status = status;

      const response = await api.get("/doctor/appointments", {
        params
      });

      setAppointments(response.data.appointments || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load appointments"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, [date, status]);

  const openConsultation = (appointmentId) => {
    navigate(`/doctor/consultations/${appointmentId}`);
  };

  const filteredAppointments = appointments.filter((item) => {
    const patient = item.patient || {};

    const searchText = [
      item.appointmentNo,
      patient.name,
      patient.hospitalId,
      patient.mobile,
      item.reason
    ]
      .join(" ")
      .toLowerCase();

    return searchText.includes(search.toLowerCase());
  });

  return (
    <AppLayout>
      <div className="doctor-appointments-page">
        <div className="doctor-appointments-heading">
          <div>
            <h1>My Appointments</h1>
            <p>View your assigned patient appointments.</p>
          </div>

          <button onClick={loadAppointments} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="doctor-appointment-filters">
          <input
            type="text"
            placeholder="Search patient, ID or appointment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="checked_in">Checked In</option>
            <option value="in_consultation">In Consultation</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No Show</option>
          </select>

          <button
            className="doctor-clear-filter"
            onClick={() => {
              setDate("");
              setStatus("");
              setSearch("");
            }}
          >
            Clear
          </button>
        </div>

        <div className="doctor-appointment-count">
          Appointments Found:{" "}
          <strong>{filteredAppointments.length}</strong>
        </div>

        {error && (
          <p className="doctor-appointment-error">{error}</p>
        )}

        {loading ? (
          <p>Loading appointments...</p>
        ) : filteredAppointments.length === 0 ? (
          <div className="doctor-appointment-empty">
            <h3>No appointments found</h3>
            <p>Try changing the date or status filter.</p>
          </div>
        ) : (
          <div className="doctor-appointment-table-wrapper">
            <table className="doctor-appointment-table">
              <thead>
                <tr>
                  <th>Appointment ID</th>
                  <th>Patient</th>
                  <th>Mobile</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredAppointments.map((item) => (
                  <tr key={item._id}>
                    <td>{item.appointmentNo}</td>

                    <td>
                      <strong>
                        {item.patient?.name || "N/A"}
                      </strong>
                      <small>
                        {item.patient?.hospitalId || ""}
                      </small>
                    </td>

                    <td>{item.patient?.mobile || "N/A"}</td>
                    <td>{item.appointmentDate}</td>
                    <td>{item.appointmentTime}</td>
                    <td>{item.reason}</td>

                    <td>
                      <span
                        className={`doctor-appointment-status ${item.status}`}
                      >
                        {item.status?.replaceAll("_", " ")}
                      </span>
                    </td>

                    <td>
                      {item.status === "checked_in" && (
                        <button
                          onClick={() =>
                            openConsultation(item._id)
                          }
                        >
                          Start Consultation
                        </button>
                      )}

                      {item.status === "in_consultation" && (
                        <button
                          onClick={() =>
                            openConsultation(item._id)
                          }
                        >
                          Continue
                        </button>
                      )}

                      {item.status === "completed" && (
                        <button
                          onClick={() =>
                            openConsultation(item._id)
                          }
                        >
                          View Consultation
                        </button>
                      )}

                      {(item.status === "scheduled" ||
                        item.status === "cancelled" ||
                        item.status === "no_show") && (
                        <span className="doctor-appointment-no-action">
                          No action
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
