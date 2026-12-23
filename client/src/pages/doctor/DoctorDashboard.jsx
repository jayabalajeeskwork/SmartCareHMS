import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./DoctorDashboard.css";

export default function DoctorDashboard() {
  const navigate = useNavigate();

  const [data, setData] = useState({
    summary: {},
    appointments: []
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/doctor/dashboard");

      setData({
        summary: response.data.summary || {},
        appointments: response.data.appointments || []
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load doctor dashboard"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const summary = data.summary;

  return (
    <AppLayout>
      <div className="doctor-dashboard">
        <div className="doctor-dashboard-header">
          <div>
            <h1>Doctor Dashboard</h1>
            <p>Manage your appointments and patient consultations.</p>
          </div>

          <button onClick={loadDashboard}>Refresh</button>
        </div>

        <div className="doctor-stat-grid">
          <div className="doctor-stat-card">
            <span>Today's Appointments</span>
            <h2>{summary.totalAppointments || 0}</h2>
          </div>

          <div className="doctor-stat-card">
            <span>Scheduled</span>
            <h2>{summary.scheduled || 0}</h2>
          </div>

          <div className="doctor-stat-card">
            <span>Checked In</span>
            <h2>{summary.checkedIn || 0}</h2>
          </div>

          <div className="doctor-stat-card">
            <span>In Consultation</span>
            <h2>{summary.inConsultation || 0}</h2>
          </div>

          <div className="doctor-stat-card">
            <span>Completed</span>
            <h2>{summary.completed || 0}</h2>
          </div>
        </div>

        <div className="doctor-appointments-section">
          <h2>Today's Appointments</h2>

          {loading ? (
            <p>Loading appointments...</p>
          ) : error ? (
            <p className="doctor-error">{error}</p>
          ) : data.appointments.length === 0 ? (
            <p className="doctor-empty">No appointments scheduled for today.</p>
          ) : (
            <div className="doctor-table-wrapper">
              <table className="doctor-appointments-table">
                <thead>
                  <tr>
                    <th>Appointment ID</th>
                    <th>Patient</th>
                    <th>Mobile</th>
                    <th>Time</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {data.appointments.map((appointment) => (
                    <tr key={appointment._id}>
                      <td>{appointment.appointmentNo}</td>

                      <td>
                        <strong>{appointment.patient?.name || "N/A"}</strong>
                        <small>
                          {appointment.patient?.hospitalId || ""}
                        </small>
                      </td>

                      <td>{appointment.patient?.mobile || "N/A"}</td>
                      <td>{appointment.appointmentTime}</td>
                      <td>{appointment.reason}</td>

                      <td>
                        <span
                          className={`doctor-status ${appointment.status}`}
                        >
                          {appointment.status?.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td>
                        {appointment.status === "checked_in" ||
                        appointment.status === "in_consultation" ? (
                          <button
                            className="doctor-consult-btn"
                            onClick={() =>
                              navigate(
                                `/doctor/consultations/${appointment._id}`
                              )
                            }
                          >
                            {appointment.status === "checked_in"
                              ? "Start Consultation"
                              : "Continue Consultation"}
                          </button>
                        ) : (
                          <span className="doctor-no-action">No action</span>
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
}