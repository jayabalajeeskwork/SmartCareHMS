
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: String,
      required: true,
      unique: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    mobile: {
      type: String,
      required: true,
      unique: true
    },

    password: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: [
        "admin",
        "doctor",
        "receptionist",
        "lab_staff",
        "pharmacist",
        "patient"
      ],
      required: true
    },

    isActive: {
      type: Boolean,
      default: true
    },

    gender: {
      type: String,
      default: ""
    },

    dateOfBirth: {
      type: Date,
      default: null
    },

    address: {
      type: String,
      default: ""
    },

    bloodGroup: {
      type: String,
      default: ""
    },

    emergencyContact: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

const User = mongoose.model("User", userSchema);

export default User;
