
import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  Pill,
  RefreshCw,
  UserRound
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";
import "./PatientPrescriptions.css";

function PatientPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPrescriptions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/patient-portal/prescriptions");
      setPrescriptions(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your prescriptions."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrescriptions();
  }, [fetchPrescriptions]);

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const getStatusClass = (status) => {
    const normalized = (status || "pending").toLowerCase();

    if (normalized === "dispensed" || normalized === "completed") {
      return "patient-prescription-status-success";
    }

    if (normalized === "partially_dispensed") {
      return "patient-prescription-status-partial";
    }

    if (normalized === "cancelled") {
      return "patient-prescription-status-cancelled";
    }

    return "patient-prescription-status-pending";
  };

  const formatStatus = (status) => {
    if (!status) return "Pending";

    return status
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  return (
    <AppLayout>
      <div className="patient-prescriptions-page">
        <div className="patient-prescriptions-header">
          <div>
            <span className="patient-prescriptions-eyebrow">
              PATIENT PORTAL
            </span>
            <h1>My Prescriptions</h1>
            <p>View medicines prescribed by your doctors and their status.</p>
          </div>

          <button
            type="button"
            className="patient-prescriptions-refresh"
            onClick={fetchPrescriptions}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        <div className="patient-prescriptions-summary">
          <div className="patient-prescriptions-summary-icon">
            <Pill size={23} />
          </div>
          <div>
            <span>Total Prescriptions</span>
            <strong>{prescriptions.length}</strong>
          </div>
        </div>

        {error && (
          <div className="patient-prescriptions-error">{error}</div>
        )}

        {loading ? (
          <div className="patient-prescriptions-message">
            Loading your prescriptions...
          </div>
        ) : prescriptions.length === 0 ? (
          <div className="patient-prescriptions-empty">
            <div className="patient-prescriptions-empty-icon">
              <ClipboardList size={30} />
            </div>
            <h3>No prescriptions available</h3>
            <p>
              Prescriptions issued by your doctor will appear here.
            </p>
          </div>
        ) : (
          <div className="patient-prescriptions-list">
            {prescriptions.map((prescription) => (
              <article
                className="patient-prescription-card"
                key={prescription._id}
              >
                <div className="patient-prescription-card-header">
                  <div className="patient-prescription-heading">
                    <div className="patient-prescription-icon">
                      <Pill size={20} />
                    </div>

                    <div>
                      <h3>
                        {prescription.prescriptionNo ||
                          "Prescription"}
                      </h3>
                      <span>
                        Appointment:{" "}
                        {prescription.appointment?.appointmentNo || "—"}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`patient-prescription-status ${getStatusClass(
                      prescription.status
                    )}`}
                  >
                    {formatStatus(prescription.status)}
                  </span>
                </div>

                <div className="patient-prescription-metadata">
                  <div>
                    <UserRound size={16} />
                    <span>
                      {prescription.doctor?.name || "Doctor not available"}
                    </span>
                  </div>

                  <div>
                    <CalendarDays size={16} />
                    <span>
                      Prescribed: {formatDate(prescription.createdAt)}
                    </span>
                  </div>
                </div>

                {prescription.diagnosis && (
                  <div className="patient-prescription-diagnosis">
                    <strong>Diagnosis</strong>
                    <p>{prescription.diagnosis}</p>
                  </div>
                )}

                <div className="patient-prescription-medicines">
                  <h4>Prescribed Medicines</h4>

                  {(prescription.items || []).length === 0 ? (
                    <p className="patient-prescription-no-items">
                      No medicine details available.
                    </p>
                  ) : (
                    <div className="patient-prescription-table-wrapper">
                      <table className="patient-prescription-table">
                        <thead>
                          <tr>
                            <th>Medicine</th>
                            <th>Dosage</th>
                            <th>Frequency</th>
                            <th>Duration</th>
                            <th>Quantity</th>
                            <th>Dispensed</th>
                          </tr>
                        </thead>

                        <tbody>
                          {prescription.items.map((item, index) => (
                            <tr key={item._id || index}>
                              <td data-label="Medicine">
                                <strong>{item.medicineName || "—"}</strong>
                                {item.strength && (
                                  <small>{item.strength}</small>
                                )}
                                {item.dosageForm && (
                                  <small>{item.dosageForm}</small>
                                )}
                              </td>

                              <td data-label="Dosage">
                                {item.dosage || "—"}
                              </td>

                              <td data-label="Frequency">
                                {item.frequency || "—"}
                              </td>

                              <td data-label="Duration">
                                {item.duration || "—"}
                              </td>

                              <td data-label="Quantity">
                                {item.quantity ?? "—"}
                              </td>

                              <td data-label="Dispensed">
                                {item.dispensedQuantity ?? 0}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {prescription.instructions && (
                  <div className="patient-prescription-instructions">
                    <strong>Doctor's Instructions</strong>
                    <p>{prescription.instructions}</p>
                  </div>
                )}

                {prescription.notes && (
                  <div className="patient-prescription-notes">
                    <strong>Additional Notes</strong>
                    <p>{prescription.notes}</p>
                  </div>
                )}

                {(prescription.dispensingRecords || []).length > 0 && (
                  <div className="patient-prescription-dispensing">
                    <h4>Dispensing History</h4>

                    {prescription.dispensingRecords.map((record, index) => (
                      <div
                        className="patient-prescription-dispensing-row"
                        key={record._id || index}
                      >
                        <div>
                          <strong>{record.medicine?.medicineName || "Medicine"}</strong>
                          <span>
                            Batch: {record.batchNumber || "—"}
                          </span>
                        </div>

                        <div>
                          <strong>Quantity: {record.quantity ?? "—"}</strong>
                          <span>
                            {formatDate(record.dispensedAt)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default PatientPrescriptions;
