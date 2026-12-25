
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios";
import AppLayout from "../../components/AppLayout";
import "./Consultation.css";

const emptyForm = {
  symptoms: "",
  clinicalNotes: "",
  diagnosis: "",
  treatmentPlan: "",
  advice: "",
  followUpDate: ""
};

const emptyMedicine = {
  medicineName: "",
  genericName: "",
  strength: "",
  dosageForm: "Tablet",
  dosage: "",
  frequency: "",
  duration: "",
  quantity: 1,
  instructions: ""
};

export default function Consultation() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Prescription state
  const [medicines, setMedicines] = useState([
    { ...emptyMedicine }
  ]);

  const [prescriptionNotes, setPrescriptionNotes] = useState("");
  const [existingPrescription, setExistingPrescription] = useState(null);
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);
  const [prescriptionSaving, setPrescriptionSaving] = useState(false);
  const [prescriptionMessage, setPrescriptionMessage] = useState("");
  const [prescriptionError, setPrescriptionError] = useState("");

  const loadExistingPrescription = async (currentAppointment) => {
    try {
      setPrescriptionLoading(true);
      setPrescriptionError("");

      const response = await api.get("/prescriptions/doctor");

      const prescriptions = response.data.prescriptions || [];

      const existing = prescriptions.find((item) => {
        const prescriptionAppointment =
          item.appointment?._id || item.appointment;

        return String(prescriptionAppointment) ===
          String(currentAppointment._id);
      });

      setExistingPrescription(existing || null);
    } catch (err) {
      setPrescriptionError(
        err.response?.data?.message ||
        "Unable to load existing prescription."
      );
    } finally {
      setPrescriptionLoading(false);
    }
  };

  const loadConsultation = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/doctor/consultations/${appointmentId}`
      );

      const currentAppointment = response.data.appointment;

      setAppointment(currentAppointment);

      if (response.data.record) {
        const record = response.data.record;

        setForm({
          symptoms: record.symptoms || "",
          clinicalNotes: record.clinicalNotes || "",
          diagnosis: record.diagnosis || "",
          treatmentPlan: record.treatmentPlan || "",
          advice: record.advice || "",
          followUpDate: record.followUpDate || ""
        });
      }

      if (currentAppointment.status === "checked_in") {
        await api.post(
          `/doctor/consultations/${appointmentId}/start`
        );

        setAppointment((previous) => ({
          ...previous,
          status: "in_consultation"
        }));
      }

      await loadExistingPrescription(currentAppointment);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to open consultation"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConsultation();
  }, [appointmentId]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const saveDraft = async () => {
    try {
      setSaving(true);
      setMessage("");
      setError("");

      const response = await api.put(
        `/doctor/consultations/${appointmentId}`,
        form
      );

      setMessage(response.data.message);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save consultation"
      );
    } finally {
      setSaving(false);
    }
  };
const completeConsultation = async () => {
  if (!form.diagnosis.trim()) {
    setError("Please enter the diagnosis before completing.");
    return;
  }

  try {
    setSaving(true);
    setMessage("");
    setError("");

    // Save clinical details first
    await api.put(
      `/doctor/consultations/${appointmentId}`,
      form
    );

    // Complete consultation
    const response = await api.post(
      `/doctor/consultations/${appointmentId}/complete`
    );

    // Keep the consultation page open
    setAppointment((previous) => ({
      ...previous,
      status: "completed"
    }));

    setMessage(
      response.data.message ||
      "Consultation completed successfully. You can still create the prescription."
    );

  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Unable to complete consultation."
    );
  } finally {
    setSaving(false);
  }
};

  // Prescription medicine fields
  const handleMedicineChange = (index, event) => {
    const { name, value } = event.target;

    setMedicines((previous) =>
      previous.map((medicine, medicineIndex) =>
        medicineIndex === index
          ? { ...medicine, [name]: value }
          : medicine
      )
    );
  };

  const addMedicine = () => {
    setMedicines((previous) => [
      ...previous,
      { ...emptyMedicine }
    ]);
  };

  const removeMedicine = (index) => {
    setMedicines((previous) =>
      previous.filter((_, medicineIndex) => medicineIndex !== index)
    );
  };

  const createPrescription = async () => {
    setPrescriptionMessage("");
    setPrescriptionError("");

    if (!appointment?._id) {
      setPrescriptionError("Appointment information is missing.");
      return;
    }

    if (medicines.length === 0) {
      setPrescriptionError("Add at least one medicine.");
      return;
    }

    for (let index = 0; index < medicines.length; index++) {
      const medicine = medicines[index];

      if (
        !medicine.medicineName.trim() ||
        !medicine.strength.trim() ||
        !medicine.dosage.trim() ||
        !medicine.frequency.trim() ||
        !medicine.duration.trim() ||
        !Number.isInteger(Number(medicine.quantity)) ||
        Number(medicine.quantity) < 1
      ) {
        setPrescriptionError(
          `Please complete all required fields for Medicine ${index + 1}.`
        );
        return;
      }
    }

    try {
      setPrescriptionSaving(true);

      const response = await api.post("/prescriptions/doctor", {
        appointmentId: appointment._id,
        items: medicines.map((medicine) => ({
          ...medicine,
          quantity: Number(medicine.quantity)
        })),
        notes: prescriptionNotes
      });

      setExistingPrescription(response.data.prescription);

      setPrescriptionMessage(
        response.data.message || "Prescription created successfully."
      );
    } catch (err) {
      setPrescriptionError(
        err.response?.data?.message ||
        "Unable to create prescription."
      );
    } finally {
      setPrescriptionSaving(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <p>Loading consultation...</p>
      </AppLayout>
    );
  }

  if (error && !appointment) {
    return (
      <AppLayout>
        <div className="consultation-page">
          <p className="consultation-error">{error}</p>

          <button onClick={() => navigate("/doctor")}>
            Back to Dashboard
          </button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="consultation-page">

        <div className="consultation-header">
          <div>
            <h1>Patient Consultation</h1>
            <p>Record clinical information for this appointment.</p>
          </div>

          <button
            className="consultation-back-btn"
            onClick={() => navigate("/doctor")}
          >
            Back to Dashboard
          </button>
        </div>

        {appointment && (
          <div className="consultation-patient-card">
            <h2>Patient Information</h2>

            <div className="consultation-patient-grid">
              <p>
                <strong>Patient:</strong>{" "}
                {appointment.patient?.name}
              </p>

              <p>
                <strong>Patient ID:</strong>{" "}
                {appointment.patient?.hospitalId}
              </p>

              <p>
                <strong>Mobile:</strong>{" "}
                {appointment.patient?.mobile}
              </p>

              <p>
                <strong>Gender:</strong>{" "}
                {appointment.patient?.gender || "Not provided"}
              </p>

              <p>
                <strong>Blood Group:</strong>{" "}
                {appointment.patient?.bloodGroup || "Not provided"}
              </p>

              <p>
                <strong>Appointment:</strong>{" "}
                {appointment.appointmentNo}
              </p>
            </div>
          </div>
        )}

        {/* Clinical Details */}
        <div className="consultation-form-card">
          <h2>Clinical Details</h2>

          {message && (
            <div className="consultation-success">
              {message}
            </div>
          )}

          {error && (
            <div className="consultation-error">
              {error}
            </div>
          )}

          <div className="consultation-field">
            <label>Symptoms</label>
            <textarea
              name="symptoms"
              value={form.symptoms}
              onChange={handleChange}
              placeholder="Enter patient symptoms"
            />
          </div>

          <div className="consultation-field">
            <label>Clinical Notes</label>
            <textarea
              name="clinicalNotes"
              value={form.clinicalNotes}
              onChange={handleChange}
              placeholder="Enter examination findings and clinical observations"
            />
          </div>

          <div className="consultation-field">
            <label>Diagnosis *</label>
            <textarea
              name="diagnosis"
              value={form.diagnosis}
              onChange={handleChange}
              placeholder="Enter diagnosis"
            />
          </div>

          <div className="consultation-field">
            <label>Treatment Plan</label>
            <textarea
              name="treatmentPlan"
              value={form.treatmentPlan}
              onChange={handleChange}
              placeholder="Enter treatment plan"
            />
          </div>

          <div className="consultation-field">
            <label>Advice</label>
            <textarea
              name="advice"
              value={form.advice}
              onChange={handleChange}
              placeholder="Enter patient advice"
            />
          </div>

          <div className="consultation-field">
            <label>Follow-up Date</label>
            <input
              type="date"
              name="followUpDate"
              value={form.followUpDate}
              onChange={handleChange}
            />
          </div>

          <div className="consultation-actions">
            <button
  className="consultation-complete-btn"
  onClick={completeConsultation}
  disabled={saving || appointment?.status === "completed"}
>
  {appointment?.status === "completed"
    ? "Consultation Completed"
    : saving
      ? "Processing..."
      : "Complete Consultation"}
</button>

            <button
              className="consultation-complete-btn"
              onClick={completeConsultation}
              disabled={saving}
            >
              {saving ? "Processing..." : "Complete Consultation"}
            </button>
          </div>

          <p className="consultation-note">
            Clinical information is restricted to authorized doctor
            consultation workflows.
          </p>
        </div>

        {/* Prescription Section */}
        <div className="consultation-form-card prescription-card">

          <div className="prescription-header">
            <div>
              <h2>Medicine Prescription</h2>
              <p>
                Add medicines prescribed for this patient.
              </p>
            </div>

            <span className="prescription-tag">
              Doctor
            </span>
          </div>

          {prescriptionLoading && (
            <p>Checking existing prescription...</p>
          )}

          {prescriptionError && (
            <div className="consultation-error">
              {prescriptionError}
            </div>
          )}

          {prescriptionMessage && (
            <div className="consultation-success">
              {prescriptionMessage}
            </div>
          )}

          {existingPrescription ? (
            <div className="existing-prescription">

              <div className="existing-prescription-heading">
                <div>
                  <strong>
                    {existingPrescription.prescriptionNo}
                  </strong>

                  <p>
                    Prescription already created for this appointment.
                  </p>
                </div>

                <span className={`prescription-status ${existingPrescription.status}`}>
                  {existingPrescription.status.replaceAll("_", " ")}
                </span>
              </div>

              {existingPrescription.items?.map((medicine, index) => (
                <div
                  className="prescription-summary-item"
                  key={medicine._id || index}
                >
                  <strong>
                    {index + 1}. {medicine.medicineName}
                  </strong>

                  <p>
                    {medicine.strength} · {medicine.dosageForm}
                  </p>

                  <p>
                    Dosage: {medicine.dosage}
                  </p>

                  <p>
                    Frequency: {medicine.frequency}
                  </p>

                  <p>
                    Duration: {medicine.duration}
                  </p>

                  <p>
                    Quantity: {medicine.quantity}
                  </p>

                  {medicine.instructions && (
                    <p>
                      Instructions: {medicine.instructions}
                    </p>
                  )}
                </div>
              ))}

              {existingPrescription.notes && (
                <p className="prescription-notes">
                  <strong>Prescription Notes:</strong>{" "}
                  {existingPrescription.notes}
                </p>
              )}

              <p className="consultation-note">
                This prescription is already saved. Editing and
                replacement are not enabled in this version.
              </p>
            </div>
          ) : (
            <>
              {medicines.map((medicine, index) => (
                <div
                  className="prescription-medicine-card"
                  key={index}
                >
                  <div className="prescription-medicine-heading">
                    <h3>Medicine {index + 1}</h3>

                    {medicines.length > 1 && (
                      <button
                        type="button"
                        className="prescription-remove-btn"
                        onClick={() => removeMedicine(index)}
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="prescription-fields-grid">

                    <div className="consultation-field">
                      <label>Medicine Name *</label>
                      <input
                        name="medicineName"
                        value={medicine.medicineName}
                        onChange={(event) =>
                          handleMedicineChange(index, event)
                        }
                        placeholder="Medicine name"
                      />
                    </div>

                    <div className="consultation-field">
                      <label>Generic Name</label>
                      <input
                        name="genericName"
                        value={medicine.genericName}
                        onChange={(event) =>
                          handleMedicineChange(index, event)
                        }
                        placeholder="Generic name"
                      />
                    </div>

                    <div className="consultation-field">
                      <label>Strength *</label>
                      <input
                        name="strength"
                        value={medicine.strength}
                        onChange={(event) =>
                          handleMedicineChange(index, event)
                        }
                        placeholder="Example: 500 mg"
                      />
                    </div>

                    <div className="consultation-field">
                      <label>Dosage Form *</label>
                      <select
                        name="dosageForm"
                        value={medicine.dosageForm}
                        onChange={(event) =>
                          handleMedicineChange(index, event)
                        }
                      >
                        <option value="Tablet">Tablet</option>
                        <option value="Capsule">Capsule</option>
                        <option value="Syrup">Syrup</option>
                        <option value="Injection">Injection</option>
                        <option value="Cream">Cream</option>
                        <option value="Ointment">Ointment</option>
                        <option value="Drops">Drops</option>
                        <option value="Inhaler">Inhaler</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="consultation-field">
                      <label>Dosage *</label>
                      <input
                        name="dosage"
                        value={medicine.dosage}
                        onChange={(event) =>
                          handleMedicineChange(index, event)
                        }
                        placeholder="Example: As directed"
                      />
                    </div>

                    <div className="consultation-field">
                      <label>Frequency *</label>
                      <input
                        name="frequency"
                        value={medicine.frequency}
                        onChange={(event) =>
                          handleMedicineChange(index, event)
                        }
                        placeholder="Example: As prescribed"
                      />
                    </div>

                    <div className="consultation-field">
                      <label>Duration *</label>
                      <input
                        name="duration"
                        value={medicine.duration}
                        onChange={(event) =>
                          handleMedicineChange(index, event)
                        }
                        placeholder="Example: 5 days"
                      />
                    </div>

                    <div className="consultation-field">
                      <label>Quantity *</label>
                      <input
                        type="number"
                        name="quantity"
                        min="1"
                        step="1"
                        value={medicine.quantity}
                        onChange={(event) =>
                          handleMedicineChange(index, event)
                        }
                      />
                    </div>

                  </div>

                  <div className="consultation-field">
                    <label>Additional Instructions</label>
                    <textarea
                      name="instructions"
                      value={medicine.instructions}
                      onChange={(event) =>
                        handleMedicineChange(index, event)
                      }
                      placeholder="Enter additional instructions"
                    />
                  </div>

                </div>
              ))}

              <button
                type="button"
                className="prescription-add-btn"
                onClick={addMedicine}
              >
                + Add Another Medicine
              </button>

              <div className="consultation-field prescription-notes-field">
                <label>Prescription Notes</label>
                <textarea
                  value={prescriptionNotes}
                  onChange={(event) =>
                    setPrescriptionNotes(event.target.value)
                  }
                  placeholder="Additional prescription notes"
                />
              </div>

              <button
                type="button"
                className="prescription-save-btn"
                onClick={createPrescription}
                disabled={
                  prescriptionSaving ||
                  prescriptionLoading ||
                  !appointment?._id
                }
              >
                {prescriptionSaving
                  ? "Creating Prescription..."
                  : "Create Prescription"}
              </button>
            </>
          )}

          <p className="consultation-note">
            Prescription creation is restricted to the doctor assigned
            to this appointment. The pharmacist will dispense medicines
            separately after checking inventory.
          </p>

        </div>

      </div>
    </AppLayout>
  );
}
