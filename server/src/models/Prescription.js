
import mongoose from "mongoose";

// Individual medicine batch dispensing history
const dispensingRecordSchema = new mongoose.Schema(
  {
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medicine",
      required: true
    },

    batchNumber: {
      type: String,
      required: true,
      trim: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },

    dispensedAt: {
      type: Date,
      default: Date.now
    },

    dispensedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { _id: true }
);

// Prescription medicine item
const prescriptionItemSchema = new mongoose.Schema(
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

    dosage: {
      type: String,
      required: true,
      trim: true
    },

    frequency: {
      type: String,
      required: true,
      trim: true
    },

    duration: {
      type: String,
      required: true,
      trim: true
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    instructions: {
      type: String,
      trim: true,
      default: ""
    },

    // Total quantity already dispensed
    dispensedQuantity: {
      type: Number,
      default: 0,
      min: 0
    },

    // Actual batch-wise dispensing details
    dispensingRecords: {
      type: [dispensingRecordSchema],
      default: []
    }
  },
  { timestamps: true }
);

// Main prescription schema
const prescriptionSchema = new mongoose.Schema(
  {
    prescriptionNo: {
      type: String,
      unique: true,
      required: true,
      trim: true
    },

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

    items: {
      type: [prescriptionItemSchema],
      validate: {
        validator: (items) =>
          items.length > 0 && items.length <= 20,
        message:
          "Prescription must contain between 1 and 20 medicines."
      }
    },

    notes: {
      type: String,
      trim: true,
      default: ""
    },

    status: {
      type: String,
      enum: [
        "pending",
        "partially_dispensed",
        "dispensing",
        "dispensed",
        "cancelled"
      ],
      default: "pending"
    },

    dispensingAt: {
      type: Date,
      default: null
    },

    dispensedAt: {
      type: Date,
      default: null
    },

    dispensedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

// Indexes
prescriptionSchema.index({
  patient: 1,
  createdAt: -1
});

prescriptionSchema.index({
  doctor: 1,
  createdAt: -1
});

prescriptionSchema.index({
  status: 1,
  createdAt: -1
});

// Export model
const Prescription = mongoose.model(
  "Prescription",
  prescriptionSchema
);

export default Prescription;
