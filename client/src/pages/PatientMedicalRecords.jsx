
import { useCallback, useEffect, useState } from "react";
import {
  ClipboardList,
  RefreshCw,
  UserRound,
  CalendarDays,
  Stethoscope,
  FileText
} from "lucide-react";

import api from "../api/axios";
import AppLayout from "../components/AppLayout";

import "./PatientMedicalRecords.css";

export default function PatientMedicalRecords() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchRecords = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/patient-portal/records");
      const data = response.data.data || [];

      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load medical records."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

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

  const DetailSection = ({ title, value }) => (
    <div className="patient-record-detail">
      <h4>{title}</h4>
      <p>{value || "Not provided"}</p>
    </div>
  );

  return (
    <AppLayout>
      <div className="patient-medical-records">
        <div className="patient-records-header">
          <div>
            <h1>Medical Records</h1>
            <p>
              View your completed consultations and medical history.
            </p>
          </div>

          <button
            className="patient-record-refresh"
            onClick={fetchRecords}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        <div className="patient-record-summary">
          <div className="patient-record-summary-icon">
            <ClipboardList size={25} />
          </div>

          <div>
            <span>Completed Medical Records</span>
            <h2>{records.length}</h2>
          </div>
        </div>

        {error && (
          <div className="patient-record-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="patient-record-empty">
            Loading medical records...
          </div>
        ) : records.length === 0 ? (
          <div className="patient-record-empty">
            <FileText size={42} />
            <h3>No medical records available</h3>
            <p>
              Your completed consultation records will appear here.
            </p>
          </div>
        ) : (
          <div className="patient-record-list">
            {records.map((record) => (
              <article
                className="patient-record-card"
                key={record._id}
              >
                <div className="patient-record-card-header">
                  <div>
                    <div className="patient-record-title">
                      <Stethoscope size={19} />
                      <h3>Consultation Record</h3>
                    </div>

                    <p className="patient-record-number">
                      Appointment:{" "}
                      {record.appointment?.appointmentNo || "Not available"}
                    </p>
                  </div>

                  <span className="patient-record-completed">
                    Completed
                  </span>
                </div>

                <div className="patient-record-meta">
                  <div>
                    <UserRound size={16} />
                    <span>
                      Dr. {record.doctor?.name || "Not available"}
                    </span>
                  </div>

                  <div>
                    <CalendarDays size={16} />
                    <span>
                      {formatDate(
                        record.appointment?.appointmentDate ||
                        record.createdAt
                      )}
                    </span>
                  </div>
                </div>

                <div className="patient-record-details-grid">
                  <DetailSection
                    title="Symptoms"
                    value={record.symptoms}
                  />

                  <DetailSection
                    title="Diagnosis"
                    value={record.diagnosis}
                  />

                  <DetailSection
                    title="Clinical Notes"
                    value={record.clinicalNotes}
                  />

                  <DetailSection
                    title="Treatment Plan"
                    value={record.treatmentPlan}
                  />

                  <DetailSection
                    title="Medical Advice"
                    value={record.advice}
                  />

                  <DetailSection
                    title="Follow-up Date"
                    value={
                      record.followUpDate
                        ? formatDate(record.followUpDate)
                        : "Not scheduled"
                    }
                  />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
