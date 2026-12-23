import { useEffect, useState } from "react";
import { Search, Edit, RefreshCw, Users } from "lucide-react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./PatientManagement.css";

const emptyForm = {
  name: "",
  mobile: "",
  gender: "",
  dateOfBirth: "",
  address: "",
  bloodGroup: "",
  emergencyContact: ""
};

export default function PatientManagement() {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadPatients = async (term = search) => {
    try {
      setLoading(true);
      const response = await api.get(
        `/admin/patients?search=${encodeURIComponent(term)}`
      );
      setPatients(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load patients");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatients("");
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadPatients(search);
  };

  const openEdit = (patient) => {
    setSelectedPatient(patient);
    setForm({
      name: patient.name || "",
      mobile: patient.mobile || "",
      gender: patient.gender || "",
      dateOfBirth: patient.dateOfBirth
        ? patient.dateOfBirth.substring(0, 10)
        : "",
      address: patient.address || "",
      bloodGroup: patient.bloodGroup || "",
      emergencyContact: patient.emergencyContact || ""
    });
    setError("");
    setMessage("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "mobile" || name === "emergencyContact") {
      setForm((previous) => ({
        ...previous,
        [name]: value.replace(/\D/g, "").slice(0, 10)
      }));
      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!/^[0-9]{10}$/.test(form.mobile)) {
      setError("Mobile number must contain exactly 10 digits.");
      return;
    }

    if (
      form.emergencyContact &&
      !/^[0-9]{10}$/.test(form.emergencyContact)
    ) {
      setError("Emergency contact must contain exactly 10 digits.");
      return;
    }

    try {
      setSaving(true);

      const response = await api.patch(
        `/admin/patients/${selectedPatient.id}`,
        form
      );

      setMessage(response.data.message);
      setSelectedPatient(null);
      await loadPatients(search);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update patient");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="patient-page">
        <div className="patient-heading">
          <div>
            <h1>Patient Management</h1>
            <p>View and manage registered hospital patients.</p>
          </div>
          <button
            className="patient-refresh"
            onClick={() => loadPatients(search)}
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        <div className="patient-summary">
          <div className="patient-summary-icon">
            <Users size={23} />
          </div>
          <div>
            <span>Total Registered Patients</span>
            <h2>{patients.length}</h2>
          </div>
        </div>

        {message && <div className="patient-success">{message}</div>}
        {error && <div className="patient-error">{error}</div>}

        <div className="patient-table-card">
          <form className="patient-search" onSubmit={handleSearch}>
            <Search size={19} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by patient name, mobile or ID"
            />
            <button type="submit">Search</button>
          </form>

          {loading ? (
            <p className="patient-empty">Loading patients...</p>
          ) : patients.length === 0 ? (
            <p className="patient-empty">No patients found.</p>
          ) : (
            <div className="patient-table-scroll">
              <table className="patient-table">
                <thead>
                  <tr>
                    <th>Patient ID</th>
                    <th>Patient Name</th>
                    <th>Mobile</th>
                    <th>Gender</th>
                    <th>Blood Group</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((patient) => (
                    <tr key={patient.id}>
                      <td className="patient-id">{patient.hospitalId}</td>
                      <td>{patient.name}</td>
                      <td>{patient.mobile}</td>
                      <td>{patient.gender || "—"}</td>
                      <td>{patient.bloodGroup || "—"}</td>
                      <td>
                        <span
                          className={`patient-status ${
                            patient.isActive ? "active" : "inactive"
                          }`}
                        >
                          {patient.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="patient-edit-button"
                          onClick={() => openEdit(patient)}
                        >
                          <Edit size={15} /> Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {selectedPatient && (
          <div className="patient-modal-backdrop">
            <form className="patient-edit-modal" onSubmit={handleSave}>
              <div className="patient-modal-heading">
                <div>
                  <h2>Edit Patient</h2>
                  <p>{selectedPatient.hospitalId}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPatient(null)}
                >
                  ×
                </button>
              </div>

              <div className="patient-form-grid">
                <label>
                  Patient Name
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Mobile Number
                  <input
                    name="mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength="10"
                    value={form.mobile}
                    onChange={handleChange}
                    required
                  />
                  <small>Enter exactly 10 digits.</small>
                </label>

                <label>
                  Gender
                  <select
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <label>
                  Date of Birth
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={form.dateOfBirth}
                    onChange={handleChange}
                  />
                </label>

                <label>
                  Blood Group
                  <select
                    name="bloodGroup"
                    value={form.bloodGroup}
                    onChange={handleChange}
                  >
                    <option value="">Select blood group</option>
                    {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(
                      (group) => (
                        <option key={group} value={group}>
                          {group}
                        </option>
                      )
                    )}
                  </select>
                </label>

                <label>
                  Emergency Contact
                  <input
                    name="emergencyContact"
                    type="tel"
                    inputMode="numeric"
                    maxLength="10"
                    value={form.emergencyContact}
                    onChange={handleChange}
                  />
                </label>

                <label className="patient-address-field">
                  Address
                  <textarea
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    rows="3"
                  />
                </label>
              </div>

              <div className="patient-modal-actions">
                <button
                  type="button"
                  className="patient-cancel"
                  onClick={() => setSelectedPatient(null)}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppLayout>
  );
}