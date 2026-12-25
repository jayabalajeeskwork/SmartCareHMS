
import mongoose from "mongoose";

// Individual invoice charge
const invoiceItemSchema = new mongoose.Schema(
  {
    sourceType: {
      type: String,
      enum: ["consultation", "laboratory", "pharmacy"],
      required: true
    },

    // Source document reference
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    // Subdocument reference for lab tests or dispensing records
    sourceDetailId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },

    // Unique identifier used to prevent duplicate invoice items
    sourceKey: {
      type: String,
      required: true,
      trim: true
    },

    description: {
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

    total: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: true }
);

// Individual payment record
const paymentSchema = new mongoose.Schema(
  {
    paymentNo: {
      type: String,
      required: true,
      trim: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01
    },

    paymentMethod: {
      type: String,
      enum: ["cash", "upi", "card", "bank_transfer", "other"],
      required: true
    },

    transactionReference: {
      type: String,
      trim: true,
      default: ""
    },

    notes: {
      type: String,
      trim: true,
      default: ""
    },

    receivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    paidAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

// Main invoice schema
const billingInvoiceSchema = new mongoose.Schema(
  {
    invoiceNo: {
      type: String,
      required: true,
      unique: true,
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
      type: [invoiceItemSchema],
      default: []
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    discount: {
      type: Number,
      min: 0,
      default: 0
    },

    tax: {
      type: Number,
      min: 0,
      default: 0
    },

    grandTotal: {
      type: Number,
      required: true,
      min: 0,
      default: 0
    },

    amountPaid: {
      type: Number,
      min: 0,
      default: 0
    },

    balanceDue: {
      type: Number,
      min: 0,
      default: 0
    },

    payments: {
      type: [paymentSchema],
      default: []
    },

    status: {
      type: String,
      enum: [
        "draft",
        "issued",
        "partially_paid",
        "paid",
        "cancelled"
      ],
      default: "draft"
    },

    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    issuedAt: {
      type: Date,
      default: null
    },

    notes: {
      type: String,
      trim: true,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

// Search indexes
billingInvoiceSchema.index({ patient: 1, createdAt: -1 });
billingInvoiceSchema.index({ doctor: 1, createdAt: -1 });
billingInvoiceSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model(
  "BillingInvoice",
  billingInvoiceSchema
);
