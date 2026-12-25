
import mongoose from "mongoose";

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
    dispensedQuantity: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

const prescriptionSchema = new mongoose.Schema(
  {
    prescriptionNo: {
      type: String,
      unique: true,
      required: true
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

export default mongoose.model(
  "Prescription",
  prescriptionSchema
);
