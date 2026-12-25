
import mongoose from "mongoose";

const testResultSchema = new mongoose.Schema(
  {
    testName: {
      type: String,
      required: true,
      trim: true
    },

    // Price copied from LabTest catalog when request is created.
    // Null supports older requests that have no recorded price.
    unitPrice: {
      type: Number,
      min: 0,
      default: null
    },

    result: {
      type: String,
      default: ""
    },

    unit: {
      type: String,
      default: ""
    },

    referenceRange: {
      type: String,
      default: ""
    },

    remarks: {
      type: String,
      default: ""
    }
  },
  { _id: true }
);

const labRequestSchema = new mongoose.Schema(
  {
    requestNo: {
      type: String,
      required: true,
      unique: true
    },

    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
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

    tests: {
      type: [testResultSchema],
      validate: {
        validator: (tests) => tests.length > 0,
        message: "At least one laboratory test is required"
      }
    },

    priority: {
      type: String,
      enum: ["normal", "urgent"],
      default: "normal"
    },

    clinicalIndication: {
      type: String,
      default: "",
      trim: true
    },

    status: {
      type: String,
      enum: [
        "requested",
        "sample_collected",
        "processing",
        "completed",
        "cancelled"
      ],
      default: "requested"
    },

    collectedAt: {
      type: Date,
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    },

    collectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    }
  },
  { timestamps: true }
);

labRequestSchema.index({ doctor: 1, createdAt: -1 });
labRequestSchema.index({ patient: 1, createdAt: -1 });
labRequestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("LabRequest", labRequestSchema);
