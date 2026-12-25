
import mongoose from "mongoose";

const labTestSchema = new mongoose.Schema(
  {
    testName: {
      type: String,
      required: true,
      trim: true,
      unique: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      set: (value) => Math.round(Number(value) * 100) / 100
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
  { timestamps: true }
);

// Additional compound index
labTestSchema.index({ isActive: 1, testName: 1 });

export default mongoose.model("LabTest", labTestSchema);
