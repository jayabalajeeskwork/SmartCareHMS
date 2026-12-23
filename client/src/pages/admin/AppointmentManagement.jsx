
import { useEffect, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./AppointmentManagement.css";

const emptyForm = {
  patientId: "",
  doctorId: "",
  appointmentDate: "",
  appointmentTime: "",
  reason: ""
};

const statusLabels = {
  scheduled: "Scheduled",
  checked_in: "Checked In",
  in_consultation: "In Consultation",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No Show"
};

// Searchable patient and doctor selector
function SearchableSelect({
  label,
  name,
  value,
  onChange,
  options,
  placeholder
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const selected = options.find(
    (item) => item._id === value
  );

  const filteredOptions = options.filter((item) => {
    const keyword = search.trim().toLowerCase();

    return [
      item.name,
      item.mobile,
      item.hospitalId
    ].some((field) =>
      String(field || "").toLowerCase().includes(keyword)
    );
  });

  const handleSearchChange = (e) => {
    const nextSearch = e.target.value;

    setSearch(nextSearch);
    setOpen(true);

    // Clear previous selection when searching again
    onChange({
      target: {
        name,
        value: ""
      }
    });
  };

  const handleSelect = (item) => {
    onChange({
      target: {
        name,
        value: item._id
      }
    });

    setSearch("");
    setOpen(false);
  };

  return (
    <div className="appointment-search-select">
      <label>{label}</label>

      <input
        type="text"
        value={
          open
            ? search
            : selected
              ? `${selected.hospitalId} - ${selected.name} (${selected.mobile})`
              : ""
        }
        placeholder={placeholder}
        autoComplete="off"
        required={!value}
        onFocus={() => {
          setSearch("");
          setOpen(true);
        }}
        onChange={handleSearchChange}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            setSearch("");
          }
        }}
      />

      {open && (
        <div className="appointment-search-options">

          {filteredOptions.length > 0 ? (
            filteredOptions.map((item) => (
              <button
                type="button"
                key={item._id}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect(item)}
              >
                <strong>{item.name}</strong>

                <small>
                  {item.hospitalId} | {item.mobile}
                </small>
              </button>
            ))
          ) : (
            <p>No matching records found.</p>
          )}

        </div>
      )}
    </div>
  );
}

export default function AppointmentManagement() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);

  const [form, setForm] = useState(emptyForm);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDate, setFilterDate] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const today = new Date();

  const minDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  // Load appointments
  const loadAppointments = async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};

      if (filterDate) {
        params.date = filterDate;
      }

      if (filterStatus !== "all") {
        params.status = filterStatus;
      }

      if (search.trim()) {
        params.search = search.trim();
      }

      const response = await api.get("/appointments", {
        params
      });

      setAppointments(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load appointments"
      );
    } finally {
      setLoading(false);
    }
  };

  // Load patients and doctors
  const loadBookingOptions = async () => {
    try {
      const [patientResponse, doctorResponse] =
        await Promise.all([
          api.get("/appointments/patients"),
          api.get("/appointments/doctors")
        ]);

      setPatients(patientResponse.data.data || []);
      setDoctors(doctorResponse.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load patients and doctors"
      );
    }
  };

  useEffect(() => {
    loadBookingOptions();
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [filterDate, filterStatus]);

  // Form handling
  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  };

  // Create appointment
  const handleCreate = async (e) => {
    e.preventDefault();

    if (!form.patientId || !form.doctorId) {
      setError("Please select both patient and doctor.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await api.post(
        "/appointments",
        form
      );

      setMessage(
        `Appointment ${response.data.data.appointmentNo} created successfully.`
      );

      setForm(emptyForm);
      setShowForm(false);

      await loadAppointments();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create appointment"
      );
    } finally {
      setSaving(false);
    }
  };

  // Update appointment status
  const handleStatus = async (appointment, status) => {
    const action =
      status === "cancelled" ? "cancel" : "check in";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} appointment ${appointment.appointmentNo}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await api.patch(
        `/appointments/${appointment._id}/status`,
        { status }
      );

      setAppointments((current) =>
        current.map((item) =>
          item._id === appointment._id
            ? response.data.data
            : item
        )
      );

      setMessage(response.data.message);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update appointment"
      );
    }
  };

  // Format date
  const getDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC"
    });
  };

  // Format time
  const getTime = (time) => {
    if (!time) return "—";

    const [hours, minutes] = time.split(":");

    const date = new Date();
    date.setHours(Number(hours), Number(minutes));

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });
  };

  const activeCount = appointments.filter(
    (item) =>
      !["completed", "cancelled", "no_show"].includes(
        item.status
      )
  ).length;

  const completedCount = appointments.filter(
    (item) => item.status === "completed"
  ).length;

  const cancelledCount = appointments.filter(
    (item) => item.status === "cancelled"
  ).length;

  return (
    <AppLayout>
      <div className="appointment-page">

        {/* Header */}
        <div className="appointment-header">
          <div>
            <h1>Appointment Management</h1>
            <p>
              Schedule and manage hospital appointments.
            </p>
          </div>

          <div className="appointment-header-actions">
            <button
              type="button"
              className="appointment-refresh"
              onClick={loadAppointments}
            >
              Refresh
            </button>

            <button
              type="button"
              className="appointment-add"
              onClick={() => {
                setShowForm((value) => !value);
                setError("");
                setMessage("");
              }}
            >
              {showForm
                ? "Close Form"
                : "+ Book Appointment"}
            </button>
          </div>
        </div>

        {/* Messages */}
        {message && (
          <div className="appointment-success">
            {message}
          </div>
        )}

        {error && (
          <div className="appointment-error">
            {error}
          </div>
        )}

        {/* Booking Form */}
        {showForm && (
          <form
            className="appointment-form"
            onSubmit={handleCreate}
          >
            <h2>Book New Appointment</h2>

            <div className="appointment-form-grid">

              {/* Search Patient */}
              <SearchableSelect
                label="Search Patient"
                name="patientId"
                value={form.patientId}
                onChange={handleChange}
                options={patients}
                placeholder="Search by name, mobile or Hospital ID"
              />

              {/* Search Doctor */}
              <SearchableSelect
                label="Search Doctor"
                name="doctorId"
                value={form.doctorId}
                onChange={handleChange}
                options={doctors}
                placeholder="Search by name, mobile or Hospital ID"
              />

              <div>
                <label>Appointment Date</label>

                <input
                  type="date"
                  name="appointmentDate"
                  min={minDate}
                  value={form.appointmentDate}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label>Appointment Time</label>

                <input
                  type="time"
                  name="appointmentTime"
                  value={form.appointmentTime}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="appointment-reason-field">
                <label>Reason for Appointment</label>

                <textarea
                  name="reason"
                  value={form.reason}
                  onChange={handleChange}
                  placeholder="Enter reason for appointment"
                  maxLength={500}
                  required
                />
              </div>

            </div>

            <button
              type="submit"
              className="appointment-submit"
              disabled={saving}
            >
              {saving
                ? "Booking..."
                : "Confirm Appointment"}
            </button>
          </form>
        )}

        {/* Summary */}
        <div className="appointment-summary">

          <div>
            <span>Appointments Shown</span>
            <strong>{appointments.length}</strong>
          </div>

          <div>
            <span>Active</span>
            <strong>{activeCount}</strong>
          </div>

          <div>
            <span>Completed</span>
            <strong>{completedCount}</strong>
          </div>

          <div>
            <span>Cancelled</span>
            <strong>{cancelledCount}</strong>
          </div>

        </div>

        {/* Appointment Table */}
        <div className="appointment-table-card">

          <div className="appointment-table-header">
            <h2>Appointments</h2>

            <div className="appointment-filters">

              <input
                type="search"
                placeholder="Search patient, doctor or ID"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    loadAppointments();
                  }
                }}
              />

              <input
                type="date"
                value={filterDate}
                onChange={(e) =>
                  setFilterDate(e.target.value)
                }
              />

              <select
                value={filterStatus}
                onChange={(e) =>
                  setFilterStatus(e.target.value)
                }
              >
                <option value="all">All Statuses</option>

                {Object.entries(statusLabels).map(
                  ([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  )
                )}
              </select>

              <button
                type="button"
                className="appointment-search-button"
                onClick={loadAppointments}
              >
                Search
              </button>

            </div>
          </div>

          {loading ? (
            <p className="appointment-loading">
              Loading appointments...
            </p>
          ) : appointments.length === 0 ? (
            <p className="appointment-empty">
              No appointments found.
            </p>
          ) : (
            <div className="appointment-table-wrapper">

              <table className="appointment-table">

                <thead>
                  <tr>
                    <th>Appointment ID</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Reason</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {appointments.map((appointment) => (
                    <tr key={appointment._id}>

                      <td>{appointment.appointmentNo}</td>

                      <td>
                        <strong>
                          {appointment.patient?.name || "—"}
                        </strong>
                        <small>
                          {appointment.patient?.hospitalId}
                        </small>
                      </td>

                      <td>
                        <strong>
                          {appointment.doctor?.name || "—"}
                        </strong>
                        <small>
                          {appointment.doctor?.hospitalId}
                        </small>
                      </td>

                      <td>
                        {getDate(appointment.appointmentDate)}
                      </td>

                      <td>
                        {getTime(appointment.appointmentTime)}
                      </td>

                      <td className="appointment-reason-cell">
                        {appointment.reason}
                      </td>

                      <td>
                        <span
                          className={`appointment-status ${appointment.status}`}
                        >
                          {statusLabels[appointment.status] ||
                            appointment.status}
                        </span>
                      </td>

                      <td>
                        <div className="appointment-row-actions">

                          {appointment.status === "scheduled" && (
                            <>
                              <button
                                type="button"
                                className="appointment-checkin"
                                onClick={() =>
                                  handleStatus(
                                    appointment,
                                    "checked_in"
                                  )
                                }
                              >
                                Check In
                              </button>

                              <button
                                type="button"
                                className="appointment-cancel"
                                onClick={() =>
                                  handleStatus(
                                    appointment,
                                    "cancelled"
                                  )
                                }
                              >
                                Cancel
                              </button>
                            </>
                          )}

                          {appointment.status === "checked_in" && (
                            <button
                              type="button"
                              className="appointment-cancel"
                              onClick={() =>
                                handleStatus(
                                  appointment,
                                  "cancelled"
                                )
                              }
                            >
                              Cancel
                            </button>
                          )}

                          {[
                            "completed",
                            "cancelled",
                            "no_show"
                          ].includes(appointment.status) && (
                            <span>—</span>
                          )}

                        </div>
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
