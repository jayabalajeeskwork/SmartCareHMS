
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Clock, RefreshCw, UserRound, XCircle } from "lucide-react";
import api from "../api/axios";
import AppLayout from "../components/AppLayout";

import "./PatientAppointments.css";

export default function PatientAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const fetchAppointments = useCallback(async () => {
    try {
      setError("");
      const response = await api.get("/appointments");

      const data = response.data.appointments || response.data.data || [];
      setAppointments(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load appointments."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleCancel = async (appointment) => {
    if (
      !window.confirm(
        `Are you sure you want to cancel appointment ${appointment.appointmentNo || ""}?`
      )
    ) {
      return;
    }

    try {
      setCancellingId(appointment._id);
      setError("");

      await api.patch(`/appointments/${appointment._id}/status`, {
        status: "cancelled"
      });

      await fetchAppointments();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to cancel appointment."
      );
    } finally {
      setCancellingId(null);
    }
  };

  const formatDate = (value) => {
    if (!value) return "Not available";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "Not available"
      : date.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric"
        });
  };

  const formatStatus = (status) =>
    (status || "unknown")
      .replaceAll("_", " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());

  const canCancel = (status) =>
    !["cancelled", "completed", "no_show"].includes(status);

  return (
    <AppLayout>
      <div className="patient-appointments">
        <div className="patient-appointments-header">
          <div>
            <h1>My Appointments</h1>
            <p>View and manage your hospital appointments.</p>
          </div>

          <button
            className="patient-refresh-btn"
            onClick={fetchAppointments}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        <div className="patient-appointment-summary">
          <div>
            <span>Total Appointments</span>
            <strong>{appointments.length}</strong>
          </div>

          <div>
            <span>Upcoming</span>
            <strong>
              {
                appointments.filter((item) =>
                  canCancel(item.status)
                ).length
              }
            </strong>
          </div>

          <div>
            <span>Completed</span>
            <strong>
              {
                appointments.filter(
                  (item) => item.status === "completed"
                ).length
              }
            </strong>
          </div>

          <div>
            <span>Cancelled</span>
            <strong>
              {
                appointments.filter(
                  (item) => item.status === "cancelled"
                ).length
              }
            </strong>
          </div>
        </div>

        {error && (
          <div className="patient-appointment-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="patient-appointment-empty">
            Loading appointments...
          </div>
        ) : appointments.length === 0 ? (
          <div className="patient-appointment-empty">
            <CalendarDays size={42} />
            <h3>No appointments found</h3>
            <p>Your appointments will appear here.</p>
          </div>
        ) : (
          <div className="patient-appointment-list">
            {appointments.map((appointment) => (
              <div
                className="patient-appointment-card"
                key={appointment._id}
              >
                <div className="patient-appointment-card-top">
                  <div>
                    <h3>
                      {appointment.appointmentNo || "Appointment"}
                    </h3>
                    <span className="patient-appointment-doctor">
                      <UserRound size={16} />
                      Dr. {appointment.doctor?.name || "Not available"}
                    </span>
                  </div>

                  <span
                    className={`patient-appointment-status ${appointment.status || "unknown"}`}
                  >
                    {formatStatus(appointment.status)}
                  </span>
                </div>

                <div className="patient-appointment-details">
                  <div>
                    <CalendarDays size={17} />
                    <span>{formatDate(appointment.appointmentDate)}</span>
                  </div>

                  <div>
                    <Clock size={17} />
                    <span>{appointment.appointmentTime || "Not available"}</span>
                  </div>
                </div>

                <div className="patient-appointment-reason">
                  <span>Reason</span>
                  <p>{appointment.reason || "Not specified"}</p>
                </div>

                {canCancel(appointment.status) && (
                  <div className="patient-appointment-actions">
                    <button
                      className="patient-cancel-btn"
                      onClick={() => handleCancel(appointment)}
                      disabled={cancellingId === appointment._id}
                    >
                      <XCircle size={16} />
                      {cancellingId === appointment._id
                        ? "Cancelling..."
                        : "Cancel Appointment"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
