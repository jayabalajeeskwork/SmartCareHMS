
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./UserManagement.css";

const roles = [
  { value: "doctor", label: "Doctor" },
  { value: "receptionist", label: "Receptionist" },
  { value: "lab_staff", label: "Lab Staff" },
  { value: "pharmacist", label: "Pharmacist" }
];

const emptyForm = {
  name: "",
  mobile: "",
  password: "",
  role: "doctor"
};

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load registered hospital users
  const loadUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/admin/users");

      setUsers(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load users"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // Search and role filtering
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const searchValue = search.toLowerCase();

      const matchesSearch = [
        user.name,
        user.mobile,
        user.hospitalId
      ].some((value) =>
        String(value || "").toLowerCase().includes(searchValue)
      );

      const matchesRole =
        filterRole === "all" || user.role === filterRole;

      return matchesSearch && matchesRole;
    });
  }, [users, search, filterRole]);

  // Form input handling
  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }));
  };

  // Create staff account
  const handleCreate = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await api.post("/admin/users", form);

      setMessage(
        `${response.data.data.name} created successfully. Hospital ID: ${response.data.data.hospitalId}`
      );

      setForm(emptyForm);
      setShowForm(false);

      await loadUsers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create staff account"
      );
    } finally {
      setSaving(false);
    }
  };

  // Activate or deactivate staff
  const handleStatus = async (user) => {
    const nextStatus = !user.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${user.name}'s account?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await api.patch(
        `/admin/users/${user.id}/status`,
        { isActive: nextStatus }
      );

      setUsers((current) =>
        current.map((item) =>
          item.id === user.id ? response.data.data : item
        )
      );

      setMessage(response.data.message);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update account"
      );
    }
  };

  const getRoleLabel = (role) => {
    return role
      .replace("_", " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  return (
    <AppLayout>
      <div className="user-management-page">

        {/* Page Header */}
        <div className="um-header">
          <div>
            <h1>User Management</h1>
            <p>Manage staff accounts in your hospital.</p>
          </div>

          <button
            className="um-add-button"
            onClick={() => {
              setShowForm(!showForm);
              setError("");
              setMessage("");
            }}
          >
            {showForm ? "Close Form" : "+ Add Staff"}
          </button>
        </div>

        {/* Notifications */}
        {message && (
          <div className="um-success">
            {message}
          </div>
        )}

        {error && (
          <div className="um-error">
            {error}
          </div>
        )}

        {/* Create Staff Form */}
        {showForm && (
          <form
            className="um-form"
            onSubmit={handleCreate}
          >
            <h2>Create Staff Account</h2>

            <div className="um-form-grid">

              <div>
                <label>Full Name</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter staff name"
                  required
                />
              </div>

              <div>
                <label>Mobile Number</label>
                <input
                  name="mobile"
                  type="tel"
                  value={form.mobile}
                  onChange={handleChange}
                  placeholder="Enter mobile number"
                  required
                />
              </div>

              <div>
                <label>Initial Password</label>
                <input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter initial password"
                  required
                />
              </div>

              <div>
                <label>Staff Role</label>
                <select
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                >
                  {roles.map((role) => (
                    <option
                      key={role.value}
                      value={role.value}
                    >
                      {role.label}
                    </option>
                  ))}
                </select>
              </div>

            </div>

            <button
              className="um-submit-button"
              disabled={saving}
            >
              {saving
                ? "Creating..."
                : "Create Staff Account"}
            </button>
          </form>
        )}

        {/* Summary Cards */}
        <div className="um-summary">

          <div>
            <span>Total Users</span>
            <strong>{users.length}</strong>
          </div>

          <div>
            <span>Active Staff</span>
            <strong>
              {users.filter(
                (user) =>
                  user.role !== "patient" &&
                  user.role !== "admin" &&
                  user.isActive
              ).length}
            </strong>
          </div>

          <div>
            <span>Patients</span>
            <strong>
              {users.filter(
                (user) => user.role === "patient"
              ).length}
            </strong>
          </div>

        </div>

        {/* Registered Users */}
        <div className="um-table-card">

          <div className="um-table-header">
            <h2>Registered Users</h2>

            <div className="um-filters">

              <input
                type="search"
                placeholder="Search name, mobile or ID"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
              >
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="doctor">Doctor</option>
                <option value="receptionist">Receptionist</option>
                <option value="lab_staff">Lab Staff</option>
                <option value="pharmacist">Pharmacist</option>
                <option value="patient">Patient</option>
              </select>

            </div>
          </div>

          {loading ? (
            <p className="um-loading">
              Loading users...
            </p>
          ) : filteredUsers.length === 0 ? (
            <p className="um-empty">
              No matching users found.
            </p>
          ) : (
            <div className="um-table-wrapper">

              <table className="um-table">

                <thead>
                  <tr>
                    <th>Hospital ID</th>
                    <th>Name</th>
                    <th>Mobile</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id}>

                      <td>{user.hospitalId}</td>

                      <td>{user.name}</td>

                      <td>{user.mobile}</td>

                      <td>{getRoleLabel(user.role)}</td>

                      <td>
                        <span
                          className={`um-status ${
                            user.isActive
                              ? "active"
                              : "inactive"
                          }`}
                        >
                          {user.isActive
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>

                      <td>
                        {user.role === "admin" ||
                        user.role === "patient" ? (
                          <span className="um-not-applicable">
                            —
                          </span>
                        ) : (
                          <button
                            className={`um-status-button ${
                              user.isActive
                                ? "deactivate"
                                : "activate"
                            }`}
                            onClick={() => handleStatus(user)}
                          >
                            {user.isActive
                              ? "Deactivate"
                              : "Activate"}
                          </button>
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
