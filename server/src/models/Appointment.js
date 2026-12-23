
import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      unique: true,
      required: true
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

    appointmentDate: {
      type: Date,
      required: true
    },

    appointmentTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },

    status: {
      type: String,
      enum: [
        "scheduled",
        "checked_in",
        "in_consultation",
        "completed",
        "cancelled",
        "no_show"
      ],
      default: "scheduled"
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

appointmentSchema.index({
  doctor: 1,
  appointmentDate: 1,
  appointmentTime: 1
});

appointmentSchema.index({
  patient: 1,
  appointmentDate: 1,
  appointmentTime: 1
});

export default mongoose.model("Appointment", appointmentSchema);
