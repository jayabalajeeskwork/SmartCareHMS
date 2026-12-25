import mongoose from "mongoose";

const hospitalSettingsSchema = new mongoose.Schema(
  {
    settingsKey: {
      type: String,
      default: "MAIN",
      unique: true,
      required: true
    },

    hospitalName: {
      type: String,
      default: "SmartCare Hospital",
      trim: true
    },

    registrationNumber: {
      type: String,
      default: ""
    },

    phone: {
      type: String,
      default: ""
    },

    email: {
      type: String,
      default: ""
    },

    website: {
      type: String,
      default: ""
    },

    logoUrl: {
      type: String,
      default: ""
    },

    address: {
      type: String,
      default: ""
    },

    city: {
      type: String,
      default: ""
    },

    state: {
      type: String,
      default: ""
    },

    postalCode: {
      type: String,
      default: ""
    },

    country: {
      type: String,
      default: "India"
    },

    openingTime: {
      type: String,
      default: "09:00"
    },

    closingTime: {
      type: String,
      default: "18:00"
    },

    workingDays: {
      type: [String],
      default: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    },

    currency: {
      type: String,
      default: "INR"
    },

    timezone: {
      type: String,
      default: "Asia/Kolkata"
    },

    appointmentSlotMinutes: {
      type: Number,
      default: 15,
      min: 5
    }
  },
  {
    timestamps: true
  }
);

const HospitalSettings = mongoose.model(
  "HospitalSettings",
  hospitalSettingsSchema
);

export default HospitalSettings;