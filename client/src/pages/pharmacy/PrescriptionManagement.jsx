
import { useEffect, useMemo, useState } from "react";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./PrescriptionManagement.css";

export default function PrescriptionManagement() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [dispensingId, setDispensingId] = useState("");
  const [expandedId, setExpandedId] = useState("");
  const [quantities, setQuantities] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const params = {};
      if (status) params.status = status;

      const response = await api.get(
        "/prescriptions/pharmacy",
        { params }
      );

      setPrescriptions(
        response.data.prescriptions || []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load prescriptions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrescriptions();
  }, [status]);

  const filteredPrescriptions = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return prescriptions;

    return prescriptions.filter((prescription) => {
      const searchText = [
        prescription.prescriptionNo,
        prescription.patient?.name,
        prescription.patient?.hospitalId,
        prescription.doctor?.name,
        prescription.doctor?.hospitalId,
        prescription.appointment?.appointmentNo,
        ...prescription.items.map((item) => item.medicineName)
      ]
        .join(" ")
        .toLowerCase();

      return searchText.includes(value);
    });
  }, [prescriptions, search]);

  const getRemaining = (item) =>
    Math.max(
      0,
      Number(item.quantity) -
      Number(item.dispensedQuantity || 0)
    );

  const updateQuantity = (
    prescriptionId,
    itemId,
    value,
    remaining
  ) => {
    const quantity = value === ""
      ? ""
      : Math.max(
          0,
          Math.min(Number(value), remaining)
        );

    setQuantities((previous) => ({
      ...previous,
      [prescriptionId]: {
        ...previous[prescriptionId],
        [itemId]: quantity
      }
    }));
  };

  const getQuantity = (prescription, item) => {
    const stored =
      quantities[prescription._id]?.[item._id];

    return stored === undefined
      ? getRemaining(item)
      : stored;
  };

  const dispensePrescription = async (prescription) => {
  try {
    setDispensingId(prescription._id);
    setError("");
    setMessage("");

    const items = prescription.items
      .map((item) => ({
        prescriptionItemId: item._id,
        quantity: Number(getQuantity(prescription, item))
      }))
      .filter((item) => item.quantity > 0);

    if (!items.length) {
      setError("Enter at least one medicine quantity to dispense.");
      return;
    }

    const response = await api.post(
      `/prescriptions/pharmacy/${prescription._id}/dispense`,
      { items }
    );

    setExpandedId("");

    setQuantities((previous) => {
      const updated = { ...previous };
      delete updated[prescription._id];
      return updated;
    });

    await loadPrescriptions();

    setMessage(
      response.data.message ||
      "Prescription dispensed successfully."
    );
  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Unable to dispense prescription."
    );
  } finally {
    setDispensingId("");
  }
};

  const totalPrescriptions = prescriptions.length;

  const pendingCount = prescriptions.filter(
    (item) => item.status === "pending"
  ).length;

  const partialCount = prescriptions.filter(
    (item) => item.status === "partially_dispensed"
  ).length;

  return (
    <AppLayout>
      <div className="prescription-page">

        <div className="prescription-heading">
          <div>
            <h1>Prescription Management</h1>
            <p>
              Review doctor prescriptions and dispense
              medicines to patients.
            </p>
          </div>

          <button
            className="prescription-refresh-btn"
            onClick={loadPrescriptions}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        <div className="prescription-stats">
          <div className="prescription-stat-card">
            <span>Total Active Prescriptions</span>
            <strong>{totalPrescriptions}</strong>
          </div>

          <div className="prescription-stat-card">
            <span>Pending</span>
            <strong>{pendingCount}</strong>
          </div>

          <div className="prescription-stat-card">
            <span>Partially Dispensed</span>
            <strong>{partialCount}</strong>
          </div>
        </div>

        <div className="prescription-toolbar">
          <input
            type="text"
            placeholder="Search prescription, patient, doctor or medicine..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">All Active Prescriptions</option>
            <option value="pending">Pending</option>
            <option value="partially_dispensed">
              Partially Dispensed
            </option>
          </select>
        </div>

        {message && (
          <div className="prescription-success">
            {message}
          </div>
        )}

        {error && (
          <div className="prescription-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="prescription-empty">
            Loading prescriptions...
          </div>
        ) : filteredPrescriptions.length === 0 ? (
          <div className="prescription-empty">
            <h3>No prescriptions found</h3>
            <p>
              New prescriptions created by doctors will
              appear here.
            </p>
          </div>
        ) : (
          <div className="prescription-list">
            {filteredPrescriptions.map((prescription) => {
              const expanded =
                expandedId === prescription._id;

              const allRemaining = prescription.items.reduce(
                (total, item) => total + getRemaining(item),
                0
              );

              return (
                <div
                  className="prescription-card"
                  key={prescription._id}
                >
                  <div className="prescription-card-header">
                    <div>
                      <span className="prescription-number">
                        {prescription.prescriptionNo}
                      </span>

                      <h3>
                        {prescription.patient?.name || "Patient"}
                      </h3>

                      <p>
                        Patient ID:{" "}
                        {prescription.patient?.hospitalId || "N/A"}
                      </p>
                    </div>

                    <span
                      className={`prescription-status ${prescription.status}`}
                    >
                      {prescription.status?.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="prescription-details-grid">
                    <div>
                      <span>Doctor</span>
                      <strong>
                        {prescription.doctor?.name || "N/A"}
                      </strong>
                    </div>

                    <div>
                      <span>Appointment</span>
                      <strong>
                        {prescription.appointment?.appointmentNo || "N/A"}
                      </strong>
                    </div>

                    <div>
                      <span>Medicines</span>
                      <strong>
                        {prescription.items.length}
                      </strong>
                    </div>

                    <div>
                      <span>Remaining Units</span>
                      <strong>{allRemaining}</strong>
                    </div>
                  </div>

                  {prescription.notes && (
                    <div className="prescription-notes">
                      <strong>Doctor's Notes</strong>
                      <p>{prescription.notes}</p>
                    </div>
                  )}

                  <button
                    className="prescription-view-btn"
                    onClick={() =>
                      setExpandedId(
                        expanded ? "" : prescription._id
                      )
                    }
                  >
                    {expanded
                      ? "Hide Medicine Details"
                      : "View / Dispense Medicines"}
                  </button>

                  {expanded && (
                    <div className="prescription-items-section">
                      <h4>Prescribed Medicines</h4>

                      <div className="prescription-item-list">
                        {prescription.items.map((item) => {
                          const remaining = getRemaining(item);
                          const quantity = getQuantity(
                            prescription,
                            item
                          );

                          return (
                            <div
                              className="prescription-medicine-item"
                              key={item._id}
                            >
                              <div className="medicine-item-info">
                                <h4>{item.medicineName}</h4>

                                <p>
                                  {item.genericName &&
                                    `${item.genericName} · `}
                                  {item.strength} · {item.dosageForm}
                                </p>

                                <div className="medicine-instructions">
                                  <span>
                                    Dosage: {item.dosage}
                                  </span>
                                  <span>
                                    Frequency: {item.frequency}
                                  </span>
                                  <span>
                                    Duration: {item.duration}
                                  </span>
                                  {item.instructions && (
                                    <span>
                                      Instructions: {item.instructions}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="medicine-quantity-info">
                                <div>
                                  <span>Prescribed</span>
                                  <strong>{item.quantity}</strong>
                                </div>

                                <div>
                                  <span>Dispensed</span>
                                  <strong>
                                    {item.dispensedQuantity || 0}
                                  </strong>
                                </div>

                                <div>
                                  <span>Remaining</span>
                                  <strong>{remaining}</strong>
                                </div>
                              </div>

                              {remaining > 0 && (
                                <div className="medicine-dispense-input">
                                  <label>
                                    Quantity to dispense
                                  </label>

                                  <input
                                    type="number"
                                    min="0"
                                    max={remaining}
                                    step="1"
                                    value={quantity}
                                    onChange={(e) =>
                                      updateQuantity(
                                        prescription._id,
                                        item._id,
                                        e.target.value,
                                        remaining
                                      )
                                    }
                                  />
                                </div>
                              )}

                              {remaining === 0 && (
                                <span className="medicine-completed-label">
                                  Fully dispensed
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="prescription-dispense-footer">
                        <p>
                          Only the entered quantities will be
                          dispensed. Stock will be deducted
                          automatically.
                        </p>

                        <button
                          className="prescription-dispense-btn"
                          disabled={
                            dispensingId === prescription._id ||
                            allRemaining === 0
                          }
                          onClick={() =>
                            dispensePrescription(prescription)
                          }
                        >
                          {dispensingId === prescription._id
                            ? "Processing..."
                            : "Confirm Dispensing"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </div>
    </AppLayout>
  );
}
