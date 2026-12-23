
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./DoctorManagement.css";

const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

const emptyForm = {
  specialization: "",
  department: "",
  qualification: "",
  experience: "0",
  consultationFee: "0",
  availableDays: [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday"
  ],
  startTime: "09:00",
  endTime: "17:00",
  bio: ""
};

export default function DoctorManagement() {
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadDoctors = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/doctors");

      setDoctors(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load doctors"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors();
  }, []);

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doctor) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch = [
        doctor.name,
        doctor.mobile,
        doctor.hospitalId,
        doctor.specialization,
        doctor.department
      ].some((value) =>
        String(value || "").toLowerCase().includes(searchText)
      );

      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && doctor.isActive) ||
        (filterStatus === "inactive" && !doctor.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [doctors, search, filterStatus]);

  const openProfileForm = (doctor) => {
    setSelectedDoctor(doctor);

    setForm({
      specialization: doctor.specialization || "",
      department: doctor.department || "",
      qualification: doctor.qualification || "",
      experience: String(doctor.experience ?? 0),
      consultationFee: String(doctor.consultationFee ?? 0),
      availableDays: doctor.availableDays?.length
        ? doctor.availableDays
        : emptyForm.availableDays,
      startTime: doctor.startTime || "09:00",
      endTime: doctor.endTime || "17:00",
      bio: doctor.bio || ""
    });

    setError("");
    setMessage("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setSelectedDoctor(null);
    setForm(emptyForm);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const toggleDay = (day) => {
    setForm((previous) => ({
      ...previous,
      availableDays: previous.availableDays.includes(day)
        ? previous.availableDays.filter((item) => item !== day)
        : [...previous.availableDays, day]
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!selectedDoctor) return;

    if (!form.availableDays.length) {
      setError("Select at least one available day.");
      return;
    }

    if (Number(form.experience) < 0 ||
        Number(form.consultationFee) < 0) {
      setError("Experience and consultation fee cannot be negative.");
      return;
    }

    if (form.startTime >= form.endTime) {
      setError("End time must be later than start time.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await api.put(
        `/admin/doctors/${selectedDoctor.id}/profile`,
        {
          ...form,
          experience: Number(form.experience),
          consultationFee: Number(form.consultationFee)
        }
      );

      setMessage(
        response.data.message ||
        "Doctor profile saved successfully"
      );

      closeForm();
      await loadDoctors();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save doctor profile"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (doctor) => {
    const nextStatus = !doctor.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${doctor.name}'s account?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await api.patch(
        `/admin/users/${doctor.id}/status`,
        { isActive: nextStatus }
      );

      setDoctors((previous) =>
        previous.map((item) =>
          item.id === doctor.id
            ? response.data.data
            : item
        )
      );

      setMessage(response.data.message);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update doctor status"
      );
    }
  };

  const activeCount = doctors.filter(
    (doctor) => doctor.isActive
  ).length;

  const profileCount = doctors.filter(
    (doctor) => doctor.profileCompleted
  ).length;

  return (
    <AppLayout>
      <div className="doctor-page">

        <div className="doctor-header">
          <div>
            <h1>Doctor Management</h1>
            <p>Manage doctor profiles, specializations and availability.</p>
          </div>

          <button
            className="doctor-refresh-btn"
            onClick={loadDoctors}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="doctor-alert doctor-error">
            {error}
          </div>
        )}

        {message && (
          <div className="doctor-alert doctor-success">
            {message}
          </div>
        )}

        <div className="doctor-summary">
          <div className="doctor-stat">
            <span>Total Doctors</span>
            <strong>{doctors.length}</strong>
          </div>

          <div className="doctor-stat">
            <span>Active Doctors</span>
            <strong>{activeCount}</strong>
          </div>

          <div className="doctor-stat">
            <span>Inactive Doctors</span>
            <strong>{doctors.length - activeCount}</strong>
          </div>

          <div className="doctor-stat">
            <span>Profiles Completed</span>
            <strong>{profileCount}</strong>
          </div>
        </div>

        <section className="doctor-table-section">
          <div className="doctor-table-header">
            <h2>Doctors</h2>

            <div className="doctor-filters">
              <input
                type="search"
                placeholder="Search name, mobile, ID, specialization..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All Doctors</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="doctor-empty">Loading doctors...</div>
          ) : filteredDoctors.length === 0 ? (
            <div className="doctor-empty">
              No doctors found.
            </div>
          ) : (
            <div className="doctor-table-wrapper">
              <table className="doctor-table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Doctor ID</th>
                    <th>Mobile</th>
                    <th>Specialization</th>
                    <th>Department</th>
                    <th>Consultation Fee</th>
                    <th>Profile</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDoctors.map((doctor) => (
                    <tr key={doctor.id}>
                      <td>
                        <strong>{doctor.name}</strong>
                      </td>

                      <td>{doctor.hospitalId}</td>
                      <td>{doctor.mobile}</td>

                      <td>
                        {doctor.specialization || "Not added"}
                      </td>

                      <td>
                        {doctor.department || "Not added"}
                      </td>

                      <td>
                        {doctor.profileCompleted
                          ? `₹${doctor.consultationFee}`
                          : "—"}
                      </td>

                      <td>
                        <span
                          className={
                            doctor.profileCompleted
                              ? "doctor-profile-done"
                              : "doctor-profile-pending"
                          }
                        >
                          {doctor.profileCompleted
                            ? "Completed"
                            : "Pending"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={
                            doctor.isActive
                              ? "doctor-active"
                              : "doctor-inactive"
                          }
                        >
                          {doctor.isActive
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="doctor-actions">
                          <button
                            className="doctor-edit-btn"
                            onClick={() => openProfileForm(doctor)}
                          >
                            {doctor.profileCompleted
                              ? "Edit Profile"
                              : "Add Profile"}
                          </button>

                          <button
                            className="doctor-status-btn"
                            onClick={() => handleStatus(doctor)}
                          >
                            {doctor.isActive
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {showForm && selectedDoctor && (
          <div className="doctor-modal-backdrop">
            <div className="doctor-modal">

              <div className="doctor-modal-header">
                <div>
                  <h2>Doctor Professional Profile</h2>
                  <p>
                    {selectedDoctor.name} · {selectedDoctor.hospitalId}
                  </p>
                </div>

                <button
                  type="button"
                  className="doctor-close-btn"
                  onClick={closeForm}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSave}>
                <div className="doctor-form-grid">

                  <label>
                    Specialization *
                    <input
                      name="specialization"
                      value={form.specialization}
                      onChange={handleChange}
                      placeholder="Example: Cardiology"
                      required
                    />
                  </label>

                  <label>
                    Department *
                    <input
                      name="department"
                      value={form.department}
                      onChange={handleChange}
                      placeholder="Example: Cardiology"
                      required
                    />
                  </label>

                  <label>
                    Qualification *
                    <input
                      name="qualification"
                      value={form.qualification}
                      onChange={handleChange}
                      placeholder="Example: MBBS, MD"
                      required
                    />
                  </label>

                  <label>
                    Experience (years) *
                    <input
                      type="number"
                      name="experience"
                      min="0"
                      value={form.experience}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    Consultation Fee (₹) *
                    <input
                      type="number"
                      name="consultationFee"
                      min="0"
                      value={form.consultationFee}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    Working Start Time *
                    <input
                      type="time"
                      name="startTime"
                      value={form.startTime}
                      onChange={handleChange}
                      required
                    />
                  </label>

                  <label>
                    Working End Time *
                    <input
                      type="time"
                      name="endTime"
                      value={form.endTime}
                      onChange={handleChange}
                      required
                    />
                  </label>

                </div>

                <div className="doctor-days-section">
                  <strong>Available Days *</strong>

                  <div className="doctor-days">
                    {weekdays.map((day) => (
                      <label key={day}>
                        <input
                          type="checkbox"
                          checked={form.availableDays.includes(day)}
                          onChange={() => toggleDay(day)}
                        />
                        {day.slice(0, 3)}
                      </label>
                    ))}
                  </div>
                </div>

                <label className="doctor-bio-label">
                  About Doctor
                  <textarea
                    name="bio"
                    rows="3"
                    value={form.bio}
                    onChange={handleChange}
                    placeholder="Enter professional information..."
                  />
                </label>

                <div className="doctor-form-actions">
                  <button
                    type="button"
                    className="doctor-cancel-btn"
                    onClick={closeForm}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="doctor-save-btn"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Profile"}
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

      </div>
    </AppLayout>
  );
}
