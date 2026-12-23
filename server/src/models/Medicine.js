
import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema(
  {
    medicineName: {
      type: String,
      required: true,
      trim: true
    },

    genericName: {
      type: String,
      trim: true,
      default: ""
    },

    category: {
      type: String,
      required: true,
      trim: true
    },

    strength: {
      type: String,
      required: true,
      trim: true
    },

    dosageForm: {
      type: String,
      required: true,
      enum: [
        "Tablet",
        "Capsule",
        "Syrup",
        "Injection",
        "Cream",
        "Ointment",
        "Drops",
        "Inhaler",
        "Other"
      ]
    },

    manufacturer: {
      type: String,
      trim: true,
      default: ""
    },

    batchNumber: {
      type: String,
      required: true,
      trim: true
    },

    expiryDate: {
      type: Date,
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },

    reorderLevel: {
      type: Number,
      min: 0,
      default: 10
    },

    isActive: {
      type: Boolean,
      default: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

// A batch number must be unique for a particular medicine.
medicineSchema.index(
  { medicineName: 1, strength: 1, batchNumber: 1 },
  { unique: true }
);

export default mongoose.model("Medicine", medicineSchema);
