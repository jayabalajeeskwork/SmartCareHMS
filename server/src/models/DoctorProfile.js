
import mongoose from "mongoose";

const doctorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    specialization: {
      type: String,
      required: true,
      trim: true
    },

    department: {
      type: String,
      required: true,
      trim: true
    },

    qualification: {
      type: String,
      required: true,
      trim: true
    },

    experience: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    consultationFee: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    availableDays: {
      type: [String],
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
      ],
      default: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
    },

    startTime: {
      type: String,
      default: "09:00"
    },

    endTime: {
      type: String,
      default: "17:00"
    },

    bio: {
      type: String,
      trim: true,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

export default mongoose.model("DoctorProfile", doctorProfileSchema);
