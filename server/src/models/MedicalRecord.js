import mongoose from "mongoose";

const medicalRecordSchema = new mongoose.Schema(
  {
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      unique: true
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    symptoms: {
      type: String,
      trim: true,
      default: ""
    },
    clinicalNotes: {
      type: String,
      trim: true,
      default: ""
    },
    diagnosis: {
      type: String,
      trim: true,
      default: ""
    },
    treatmentPlan: {
      type: String,
      trim: true,
      default: ""
    },
    advice: {
      type: String,
      trim: true,
      default: ""
    },
    followUpDate: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: ["draft", "completed"],
      default: "draft"
    }
  },
  { timestamps: true }
);

export default mongoose.model("MedicalRecord", medicalRecordSchema);