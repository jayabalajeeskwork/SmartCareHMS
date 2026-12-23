
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./MedicineManagement.css";

const emptyForm = {
  medicineName: "",
  genericName: "",
  category: "",
  strength: "",
  dosageForm: "Tablet",
  manufacturer: "",
  batchNumber: "",
  expiryDate: "",
  quantity: "",
  unitPrice: "",
  reorderLevel: "10"
};

export default function MedicineManagement() {
  const [medicines, setMedicines] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [stockMedicine, setStockMedicine] = useState(null);
  const [stockQuantity, setStockQuantity] = useState("");
  const [stockOperation, setStockOperation] = useState("add");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchMedicines = async () => {
    try {
      setLoading(true);

      const response = await api.get("/pharmacy/medicines", {
        params: { search, status }
      });

      setMedicines(response.data.medicines || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load medicines"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, [search, status]);

  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return {
      total: medicines.length,
      active: medicines.filter(item => item.isActive).length,
      lowStock: medicines.filter(
        item => item.isActive &&
          item.quantity > 0 &&
          item.quantity <= item.reorderLevel
      ).length,
      outOfStock: medicines.filter(
        item => item.isActive && item.quantity === 0
      ).length,
      expired: medicines.filter(
        item => new Date(item.expiryDate) < today
      ).length
    };
  }, [medicines]);

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
    setShowForm(true);
  };

  const openEditForm = (medicine) => {
    setEditingId(medicine._id);

    setForm({
      medicineName: medicine.medicineName || "",
      genericName: medicine.genericName || "",
      category: medicine.category || "",
      strength: medicine.strength || "",
      dosageForm: medicine.dosageForm || "Tablet",
      manufacturer: medicine.manufacturer || "",
      batchNumber: medicine.batchNumber || "",
      expiryDate: new Date(medicine.expiryDate)
        .toISOString().slice(0, 10),
      quantity: String(medicine.quantity),
      unitPrice: String(medicine.unitPrice),
      reorderLevel: String(medicine.reorderLevel)
    });

    setMessage("");
    setError("");
    setShowForm(true);
  };

  const saveMedicine = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        ...form,
        unitPrice: Number(form.unitPrice),
        reorderLevel: Number(form.reorderLevel)
      };

      if (editingId) {
        await api.put(`/pharmacy/medicines/${editingId}`, payload);
        setMessage("Medicine updated successfully");
      } else {
        await api.post("/pharmacy/medicines", {
          ...payload,
          quantity: Number(form.quantity)
        });
        setMessage("Medicine added successfully");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await fetchMedicines();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save medicine"
      );
    } finally {
      setSaving(false);
    }
  };

  const openStockForm = (medicine) => {
    setStockMedicine(medicine);
    setStockQuantity("");
    setStockOperation("add");
    setError("");
  };

  const updateStock = async (event) => {
    event.preventDefault();

    const quantity = Number(stockQuantity);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError("Enter a valid positive whole number");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await api.patch(
        `/pharmacy/medicines/${stockMedicine._id}/stock`,
        {
          quantity,
          operation: stockOperation
        }
      );

      setMessage("Stock updated successfully");
      setStockMedicine(null);
      setStockQuantity("");
      await fetchMedicines();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update stock"
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (medicine) => {
    const nextStatus = !medicine.isActive;

    if (!window.confirm(
      `${nextStatus ? "Activate" : "Deactivate"} ${medicine.medicineName}?`
    )) return;

    try {
      setError("");
      setMessage("");

      await api.patch(
        `/pharmacy/medicines/${medicine._id}/status`,
        { isActive: nextStatus }
      );

      setMessage("Medicine status updated");
      await fetchMedicines();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update status"
      );
    }
  };

  const getStockLabel = (medicine) => {
    if (medicine.quantity === 0) return "Out of Stock";
    if (medicine.quantity <= medicine.reorderLevel) return "Low Stock";
    return "In Stock";
  };

  return (
    <AppLayout>
      <div className="medicine-page">
        <div className="medicine-heading">
          <div>
            <h1>Medicine Management</h1>
            <p>Manage pharmacy medicines, batches and inventory.</p>
          </div>

          <button className="medicine-primary-btn" onClick={openAddForm}>
            + Add Medicine
          </button>
        </div>

        {message && <div className="medicine-success">{message}</div>}
        {error && <div className="medicine-error">{error}</div>}

        <div className="medicine-stats">
          <div className="medicine-stat">
            <span>Total Batches</span>
            <strong>{stats.total}</strong>
          </div>
          <div className="medicine-stat">
            <span>Active Batches</span>
            <strong>{stats.active}</strong>
          </div>
          <div className="medicine-stat">
            <span>Low Stock</span>
            <strong>{stats.lowStock}</strong>
          </div>
          <div className="medicine-stat">
            <span>Out of Stock</span>
            <strong>{stats.outOfStock}</strong>
          </div>
          <div className="medicine-stat">
            <span>Expired</span>
            <strong>{stats.expired}</strong>
          </div>
        </div>

        <div className="medicine-toolbar">
          <input
            type="search"
            placeholder="Search medicine, batch or manufacturer..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />

          <select
            value={status}
            onChange={event => setStatus(event.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button onClick={fetchMedicines}>Refresh</button>
        </div>

        <div className="medicine-table-card">
          <div className="medicine-table-title">
            <h2>Medicine Inventory</h2>
            <span>{medicines.length} batches</span>
          </div>

          {loading ? (
            <p className="medicine-empty">Loading medicines...</p>
          ) : medicines.length === 0 ? (
            <p className="medicine-empty">No medicines found.</p>
          ) : (
            <div className="medicine-table-scroll">
              <table className="medicine-table">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Batch No.</th>
                    <th>Form / Strength</th>
                    <th>Expiry</th>
                    <th>Stock</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {medicines.map(medicine => {
                    const expired =
                      new Date(medicine.expiryDate) < new Date();

                    return (
                      <tr key={medicine._id}>
                        <td>
                          <strong>{medicine.medicineName}</strong>
                          <small>{medicine.genericName || "—"}</small>
                        </td>

                        <td>{medicine.batchNumber}</td>

                        <td>
                          {medicine.dosageForm}
                          <small>{medicine.strength}</small>
                        </td>

                        <td>
                          {new Date(medicine.expiryDate).toLocaleDateString()}
                          {expired && (
                            <small className="medicine-expired-text">
                              Expired
                            </small>
                          )}
                        </td>

                        <td>
                          <strong>{medicine.quantity}</strong>
                          <small>Reorder at {medicine.reorderLevel}</small>
                        </td>

                        <td>₹{Number(medicine.unitPrice).toFixed(2)}</td>

                        <td>
                          <span className={`medicine-status ${
                            !medicine.isActive
                              ? "inactive"
                              : expired
                              ? "expired"
                              : medicine.quantity === 0
                              ? "out"
                              : medicine.quantity <= medicine.reorderLevel
                              ? "low"
                              : "available"
                          }`}>
                            {!medicine.isActive
                              ? "Inactive"
                              : expired
                              ? "Expired"
                              : getStockLabel(medicine)}
                          </span>
                        </td>

                        <td>
                          <div className="medicine-actions">
                            <button onClick={() => openEditForm(medicine)}>
                              Edit
                            </button>

                            <button
                              onClick={() => openStockForm(medicine)}
                              disabled={!medicine.isActive || expired}
                            >
                              Stock
                            </button>

                            <button
                              className="medicine-status-action"
                              onClick={() => toggleStatus(medicine)}
                            >
                              {medicine.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {showForm && (
          <div className="medicine-modal-overlay">
            <form className="medicine-modal" onSubmit={saveMedicine}>
              <div className="medicine-modal-heading">
                <h2>{editingId ? "Edit Medicine" : "Add Medicine"}</h2>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                >
                  ✕
                </button>
              </div>

              <div className="medicine-form-grid">
                <label>
                  Medicine Name *
                  <input
                    name="medicineName"
                    value={form.medicineName}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Generic Name
                  <input
                    name="genericName"
                    value={form.genericName}
                    onChange={updateField}
                  />
                </label>

                <label>
                  Category *
                  <input
                    name="category"
                    placeholder="e.g. Antibiotic"
                    value={form.category}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Strength *
                  <input
                    name="strength"
                    placeholder="e.g. 500 mg"
                    value={form.strength}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Dosage Form *
                  <select
                    name="dosageForm"
                    value={form.dosageForm}
                    onChange={updateField}
                    required
                  >
                    {[
                      "Tablet",
                      "Capsule",
                      "Syrup",
                      "Injection",
                      "Cream",
                      "Ointment",
                      "Drops",
                      "Inhaler",
                      "Other"
                    ].map(item => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Manufacturer
                  <input
                    name="manufacturer"
                    value={form.manufacturer}
                    onChange={updateField}
                  />
                </label>

                <label>
                  Batch Number *
                  <input
                    name="batchNumber"
                    value={form.batchNumber}
                    onChange={updateField}
                    required
                    disabled={Boolean(editingId)}
                  />
                </label>

                <label>
                  Expiry Date *
                  <input
                    type="date"
                    name="expiryDate"
                    value={form.expiryDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={updateField}
                    required
                  />
                </label>

                {!editingId && (
                  <label>
                    Initial Quantity *
                    <input
                      type="number"
                      name="quantity"
                      min="0"
                      step="1"
                      value={form.quantity}
                      onChange={updateField}
                      required
                    />
                  </label>
                )}

                <label>
                  Unit Price (₹) *
                  <input
                    type="number"
                    name="unitPrice"
                    min="0"
                    step="0.01"
                    value={form.unitPrice}
                    onChange={updateField}
                    required
                  />
                </label>

                <label>
                  Reorder Level
                  <input
                    type="number"
                    name="reorderLevel"
                    min="0"
                    step="1"
                    value={form.reorderLevel}
                    onChange={updateField}
                  />
                </label>
              </div>

              <div className="medicine-modal-actions">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Medicine"
                    : "Save Medicine"}
                </button>
              </div>
            </form>
          </div>
        )}

        {stockMedicine && (
          <div className="medicine-modal-overlay">
            <form className="medicine-modal medicine-stock-modal" onSubmit={updateStock}>
              <div className="medicine-modal-heading">
                <h2>Update Stock</h2>
                <button
                  type="button"
                  onClick={() => setStockMedicine(null)}
                >
                  ✕
                </button>
              </div>

              <p>
                <strong>{stockMedicine.medicineName}</strong>
                <br />
                Batch: {stockMedicine.batchNumber}
                <br />
                Current quantity: {stockMedicine.quantity}
              </p>

              <label>
                Operation
                <select
                  value={stockOperation}
                  onChange={event => setStockOperation(event.target.value)}
                >
                  <option value="add">Add Stock</option>
                  <option value="remove">Remove Stock</option>
                </select>
              </label>

              <label>
                Quantity
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={stockQuantity}
                  onChange={event => setStockQuantity(event.target.value)}
                  required
                />
              </label>

              <div className="medicine-modal-actions">
                <button
                  type="button"
                  onClick={() => setStockMedicine(null)}
                >
                  Cancel
                </button>

                <button type="submit" disabled={saving}>
                  {saving ? "Updating..." : "Update Stock"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
