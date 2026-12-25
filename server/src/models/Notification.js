import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    message: {
      type: String,
      required: true,
      trim: true
    },

    type: {
      type: String,
      enum: [
        "appointment",
        "laboratory",
        "prescription",
        "billing",
        "system"
      ],
      default: "system"
    },

    sourceModel: {
      type: String,
      default: ""
    },

    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },

    eventKey: {
      type: String,
      unique: true,
      sparse: true
    },

    isRead: {
      type: Boolean,
      default: false
    },

    readAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

notificationSchema.index({
  recipient: 1,
  isRead: 1,
  createdAt: -1
});

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;