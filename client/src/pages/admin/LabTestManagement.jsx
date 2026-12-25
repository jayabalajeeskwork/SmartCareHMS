
import { useEffect, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./LabTestManagement.css";

const initialForm = {
  testName: "",
  description: "",
  price: ""
};

export default function LabTestManagement() {
  const [tests, setTests] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchTests = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/lab-tests", {
        params: { search, status }
      });

      setTests(response.data.tests || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load laboratory tests"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
  }, [search, status]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!form.testName.trim()) {
      setError("Test name is required");
      return;
    }

    if (
      form.price === "" ||
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) < 0
    ) {
      setError("Enter a valid test price");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        testName: form.testName.trim(),
        description: form.description.trim(),
        price: Number(form.price)
      };

      if (editingId) {
        await api.put(`/lab-tests/${editingId}`, payload);
        setMessage("Laboratory test updated successfully");
      } else {
        await api.post("/lab-tests", payload);
        setMessage("Laboratory test created successfully");
      }

      resetForm();
      await fetchTests();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save laboratory test"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (test) => {
    setEditingId(test._id);

    setForm({
      testName: test.testName,
      description: test.description || "",
      price: String(test.price)
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  const handleToggleStatus = async (test) => {
    const action = test.isActive ? "deactivate" : "activate";

    if (!window.confirm(`Are you sure you want to ${action} this test?`)) {
      return;
    }

    try {
      setError("");
      setMessage("");

      await api.patch(`/lab-tests/${test._id}/status`, {
        isActive: !test.isActive
      });

      setMessage(`Laboratory test ${action}d successfully`);
      await fetchTests();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update test status"
      );
    }
  };

  const activeCount = tests.filter((test) => test.isActive).length;
  const inactiveCount = tests.filter((test) => !test.isActive).length;

  return (
    <AppLayout>
      <div className="lab-test-page">
        <div className="lab-test-header">
          <div>
            <h1>Laboratory Test Management</h1>
            <p>Manage laboratory tests and their prices.</p>
          </div>
        </div>

        {message && (
          <div className="lab-test-alert success">
            {message}
          </div>
        )}

        {error && (
          <div className="lab-test-alert error">
            {error}
          </div>
        )}

        <div className="lab-test-stats">
          <div className="lab-test-stat-card">
            <span>Total Tests</span>
            <strong>{tests.length}</strong>
          </div>

          <div className="lab-test-stat-card">
            <span>Active Tests</span>
            <strong>{activeCount}</strong>
          </div>

          <div className="lab-test-stat-card">
            <span>Inactive Tests</span>
            <strong>{inactiveCount}</strong>
          </div>
        </div>

        <div className="lab-test-form-card">
          <h2>{editingId ? "Edit Laboratory Test" : "Add Laboratory Test"}</h2>

          <form onSubmit={handleSubmit}>
            <div className="lab-test-form-grid">
              <div className="lab-test-field">
                <label>Test Name *</label>
                <input
                  type="text"
                  name="testName"
                  value={form.testName}
                  onChange={handleChange}
                  placeholder="Enter test name"
                  required
                />
              </div>

              <div className="lab-test-field">
                <label>Price (₹) *</label>
                <input
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  placeholder="Enter price"
                  required
                />
              </div>

              <div className="lab-test-field full-width">
                <label>Description</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Optional test description"
                  rows="3"
                />
              </div>
            </div>

            <div className="lab-test-form-actions">
              {editingId && (
                <button
                  type="button"
                  className="lab-test-cancel-btn"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}

              <button
                type="submit"
                className="lab-test-save-btn"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Test"
                    : "Add Test"}
              </button>
            </div>
          </form>
        </div>

        <div className="lab-test-list-card">
          <div className="lab-test-list-header">
            <div>
              <h2>Laboratory Tests</h2>
              <p>Manage available tests and prices.</p>
            </div>

            <button
              className="lab-test-refresh-btn"
              onClick={fetchTests}
              type="button"
            >
              Refresh
            </button>
          </div>

          <div className="lab-test-filters">
            <input
              type="search"
              placeholder="Search laboratory tests..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All Tests</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          {loading ? (
            <div className="lab-test-empty">Loading tests...</div>
          ) : tests.length === 0 ? (
            <div className="lab-test-empty">
              No laboratory tests found.
            </div>
          ) : (
            <div className="lab-test-table-wrapper">
              <table className="lab-test-table">
                <thead>
                  <tr>
                    <th>Test Name</th>
                    <th>Description</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {tests.map((test) => (
                    <tr key={test._id}>
                      <td data-label="Test Name">
                        <strong>{test.testName}</strong>
                      </td>

                      <td data-label="Description">
                        {test.description || "—"}
                      </td>

                      <td data-label="Price">
                        ₹{Number(test.price).toFixed(2)}
                      </td>

                      <td data-label="Status">
                        <span
                          className={`lab-test-status ${
                            test.isActive ? "active" : "inactive"
                          }`}
                        >
                          {test.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td data-label="Actions">
                        <div className="lab-test-row-actions">
                          <button
                            type="button"
                            onClick={() => handleEdit(test)}
                            className="lab-test-edit-btn"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleStatus(test)}
                            className={
                              test.isActive
                                ? "lab-test-deactivate-btn"
                                : "lab-test-activate-btn"
                            }
                          >
                            {test.isActive ? "Deactivate" : "Activate"}
                          </button>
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
