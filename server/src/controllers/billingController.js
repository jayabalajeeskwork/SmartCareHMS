
import mongoose from "mongoose";

import Appointment from "../models/Appointment.js";
import DoctorProfile from "../models/DoctorProfile.js";
import LabRequest from "../models/LabRequest.js";
import Prescription from "../models/Prescription.js";
import BillingInvoice from "../models/BillingInvoice.js";
import User from "../models/User.js";
import createNotification from "../utils/createNotification.js";

const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const makeInvoiceNumber = () => `INV-${Date.now()}`;

const makePaymentNumber = () => `PAY-${Date.now()}`;

const calculateTotals = (items, discount = 0, tax = 0) => {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + Number(item.total || 0), 0)
  );

  const safeDiscount = roundMoney(Number(discount) || 0);
  const safeTax = roundMoney(Number(tax) || 0);

  const grandTotal = roundMoney(
    Math.max(0, subtotal - safeDiscount + safeTax)
  );

  return {
    subtotal,
    discount: safeDiscount,
    tax: safeTax,
    grandTotal
  };
};

// Recalculate payment totals without deleting payment history.
const updatePaymentStatus = (invoice) => {
  const amountPaid = roundMoney(
    invoice.payments.reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0
    )
  );

  invoice.amountPaid = amountPaid;

  invoice.balanceDue = roundMoney(
    Math.max(0, invoice.grandTotal - amountPaid)
  );

  if (invoice.balanceDue <= 0) {
    invoice.status = "paid";
  } else if (amountPaid > 0) {
    invoice.status = "partially_paid";
  } else if (invoice.status !== "draft") {
    invoice.status = "issued";
  }
};

// Build invoice items from saved clinical and dispensing records.
const buildInvoiceItems = async (appointment) => {
  const items = [];

  // 1. Consultation charge
  const doctorProfile = await DoctorProfile.findOne({
    user: appointment.doctor
  }).select("consultationFee");

  if (!doctorProfile) {
    throw new Error("Doctor profile or consultation fee not found");
  }

  const consultationFee = roundMoney(doctorProfile.consultationFee);

  if (!Number.isFinite(consultationFee) || consultationFee < 0) {
    throw new Error("Invalid doctor consultation fee");
  }

  if (consultationFee > 0) {
    items.push({
      sourceType: "consultation",
      sourceId: appointment._id,
      sourceDetailId: null,
      sourceKey: `consultation:${appointment._id}`,
      description: "Doctor Consultation Fee",
      quantity: 1,
      unitPrice: consultationFee,
      total: consultationFee
    });
  }

  // 2. Laboratory requests and billing verification.
  // Fetch this patient's requests for diagnostics, but do not bill
  // requests belonging to another appointment.
  const patientLabRequests = await LabRequest.find({
    patient: appointment.patient
  }).select("requestNo appointment patient status tests");

  console.log("\n========== LAB BILLING CHECK ==========");
  console.log({
    appointmentNo: appointment.appointmentNo,
    appointmentId: String(appointment._id),
    patientId: String(appointment.patient),
    requests: patientLabRequests.map((request) => ({
      requestNo: request.requestNo,
      appointmentId: String(request.appointment),
      matchesAppointment:
        String(request.appointment) === String(appointment._id),
      status: request.status,
      tests: (request.tests || []).map((test) => ({
        testName: test.testName,
        unitPrice: test.unitPrice
      }))
    }))
  });
  console.log("========== END LAB BILLING CHECK ==========\n");

  // Only completed requests belonging to this exact appointment.
  const labRequests = patientLabRequests.filter(
    (request) =>
      String(request.appointment) === String(appointment._id) &&
      request.status === "completed"
  );

  for (const request of labRequests) {
    for (const test of request.tests || []) {
      if (
        test.unitPrice === null ||
        test.unitPrice === undefined ||
        !Number.isFinite(Number(test.unitPrice)) ||
        Number(test.unitPrice) <= 0
      ) {
        console.warn("Skipping laboratory test with invalid price:", {
          requestNo: request.requestNo,
          testName: test.testName,
          unitPrice: test.unitPrice
        });
        continue;
      }

      const unitPrice = roundMoney(test.unitPrice);

      items.push({
        sourceType: "laboratory",
        sourceId: request._id,
        sourceDetailId: test._id,
        sourceKey: `lab:${request._id}:${test._id}`,
        description: `Laboratory Test - ${test.testName}`,
        quantity: 1,
        unitPrice,
        total: unitPrice
      });
    }
  }

  // 3. Actual pharmacy dispensing records.
  const prescriptions = await Prescription.find({
    appointment: appointment._id
  });

  for (const prescription of prescriptions) {
    for (const medicineItem of prescription.items || []) {
      for (const record of medicineItem.dispensingRecords || []) {
        const quantity = Number(record.quantity);
        const unitPrice = Number(record.unitPrice);

        if (
          !Number.isInteger(quantity) ||
          quantity <= 0 ||
          !Number.isFinite(unitPrice) ||
          unitPrice <= 0
        ) {
          continue;
        }

        const safeUnitPrice = roundMoney(unitPrice);

        items.push({
          sourceType: "pharmacy",
          sourceId: prescription._id,
          sourceDetailId: record._id,
          sourceKey: `pharmacy:${prescription._id}:${record._id}`,
          description:
            `Medicine - ${medicineItem.medicineName} ` +
            `${medicineItem.strength} (${record.batchNumber})`,
          quantity,
          unitPrice: safeUnitPrice,
          total: roundMoney(quantity * safeUnitPrice)
        });
      }
    }
  }

  return items;
};

// Populate invoice consistently.
const populateInvoice = (invoiceId) =>
  BillingInvoice.findById(invoiceId)
    .populate("patient", "name mobile")
    .populate("doctor", "name mobile")
    .populate(
      "appointment",
      "appointmentNo appointmentDate appointmentTime"
    );

// @route POST /api/billing/generate/:appointmentId
// @access Admin
export const generateInvoice = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    if (!mongoose.isValidObjectId(appointmentId)) {
      return res.status(400).json({
        message: "Invalid appointment ID"
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found"
      });
    }

    if (appointment.status !== "completed") {
      return res.status(400).json({
        message: "Invoice can only be generated for completed appointments"
      });
    }

    const newItems = await buildInvoiceItems(appointment);

    let invoice = await BillingInvoice.findOne({
      appointment: appointment._id
    });

    // Create a new draft invoice.
    if (!invoice) {
      if (newItems.length === 0) {
        return res.status(400).json({
          message: "No billable charges found for this appointment"
        });
      }

      const totals = calculateTotals(newItems);

      invoice = await BillingInvoice.create({
        invoiceNo: makeInvoiceNumber(),
        appointment: appointment._id,
        patient: appointment.patient,
        doctor: appointment.doctor,
        items: newItems,
        ...totals,
        amountPaid: 0,
        balanceDue: totals.grandTotal,
        status: "draft",
        generatedBy: req.user._id
      });

      const populatedInvoice = await populateInvoice(invoice._id);

      return res.status(201).json({
        message: "Invoice generated successfully",
        invoice: populatedInvoice
      });
    }

    if (invoice.status === "cancelled") {
      return res.status(409).json({
        message: "Cancelled invoices cannot be updated"
      });
    }

    // Identify charges not already on the invoice.
    const existingKeys = new Set(
      invoice.items.map((item) => item.sourceKey)
    );

    const missingItems = newItems.filter(
      (item) => !existingKeys.has(item.sourceKey)
    );

    // Never modify a fully paid invoice.
    if (invoice.status === "paid") {
      if (missingItems.length > 0) {
        return res.status(409).json({
          message:
            "This invoice is already fully paid. New charges cannot be added to it.",
          newChargesFound: missingItems.length
        });
      }

      const populatedInvoice = await populateInvoice(invoice._id);

      return res.json({
        message: "Invoice is already fully paid. No changes made.",
        invoice: populatedInvoice
      });
    }

    if (missingItems.length === 0) {
      const populatedInvoice = await populateInvoice(invoice._id);

      return res.json({
        message: "Invoice is up to date. No duplicate charges added.",
        invoice: populatedInvoice
      });
    }

    // Append missing charges without deleting existing items.
    invoice.items.push(...missingItems);

    const totals = calculateTotals(
      invoice.items,
      invoice.discount,
      invoice.tax
    );

    Object.assign(invoice, totals);

    // Preserve payment records.
    updatePaymentStatus(invoice);

    await invoice.save();

    // =========================================
    // NOTIFICATION: NEW CHARGES ADDED
    // =========================================

    await createNotification({
      recipient: invoice.patient,
      title: "Invoice Updated",
      message: `${missingItems.length} new charge(s) have been added to invoice ${invoice.invoiceNo}. Please review your updated invoice.`,
      type: "billing",
      sourceModel: "BillingInvoice",
      sourceId: invoice._id,
      eventKey: `invoice-charges-added-${invoice._id}-${invoice.updatedAt.getTime()}`
    });

    const populatedInvoice = await populateInvoice(invoice._id);

    return res.json({
      message: `${missingItems.length} new charge(s) added successfully`,
      addedCharges: missingItems.length,
      invoice: populatedInvoice
    });

  } catch (error) {
    console.error("Generate invoice error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "An invoice already exists for this appointment"
      });
    }

    return res.status(500).json({
      message: error.message || "Failed to generate invoice"
    });
  }
};

// @route PATCH /api/billing/:id/issue
// @access Admin
export const issueInvoice = async (req, res) => {
  try {
    const invoice = await BillingInvoice.findById(req.params.id);

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found"
      });
    }

    if (invoice.status !== "draft") {
      return res.status(400).json({
        message: "Only draft invoices can be issued"
      });
    }

    if (invoice.grandTotal <= 0) {
      return res.status(400).json({
        message: "Invoice total must be greater than zero"
      });
    }

    invoice.issuedAt = new Date();

    updatePaymentStatus(invoice);

    await invoice.save();

    // =========================================
    // NOTIFICATION: INVOICE ISSUED
    // =========================================

    await createNotification({
      recipient: invoice.patient,
      title: "New Invoice Available",
      message: `Invoice ${invoice.invoiceNo} has been issued. Amount payable: ₹${invoice.grandTotal.toFixed(2)}.`,
      type: "billing",
      sourceModel: "BillingInvoice",
      sourceId: invoice._id,
      eventKey: `invoice-issued-${invoice._id}`
    });

    return res.json({
      message: "Invoice issued successfully",
      invoice
    });

  } catch (error) {
    console.error("Issue invoice error:", error);

    return res.status(500).json({
      message: "Failed to issue invoice"
    });
  }
};

// @route POST /api/billing/:id/payments
// @access Admin
export const recordPayment = async (req, res) => {
  try {
    const {
      amount,
      paymentMethod,
      transactionReference,
      notes
    } = req.body;

    const invoice = await BillingInvoice.findById(req.params.id);

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found"
      });
    }

    if (!["issued", "partially_paid"].includes(invoice.status)) {
      return res.status(400).json({
        message: "Payments can only be recorded for issued invoices"
      });
    }

    const paymentAmount = roundMoney(Number(amount));

    if (
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0
    ) {
      return res.status(400).json({
        message: "Enter a valid payment amount"
      });
    }

    if (paymentAmount > invoice.balanceDue) {
      return res.status(400).json({
        message:
          `Payment cannot exceed the outstanding balance of ₹${invoice.balanceDue.toFixed(2)}`
      });
    }

    const allowedMethods = [
      "cash",
      "upi",
      "card",
      "bank_transfer",
      "other"
    ];

    if (!allowedMethods.includes(paymentMethod)) {
      return res.status(400).json({
        message: "Invalid payment method"
      });
    }

    invoice.payments.push({
      paymentNo: makePaymentNumber(),
      amount: paymentAmount,
      paymentMethod,
      transactionReference: transactionReference || "",
      notes: notes || "",
      receivedBy: req.user._id,
      paidAt: new Date()
    });

    updatePaymentStatus(invoice);

    await invoice.save();

    // =========================================
    // NOTIFICATION: PAYMENT RECORDED
    // =========================================

    const latestPayment = invoice.payments[
      invoice.payments.length - 1
    ];

    await createNotification({
      recipient: invoice.patient,
      title: "Payment Received",
      message: `Your payment of ₹${paymentAmount.toFixed(2)} for invoice ${invoice.invoiceNo} has been recorded successfully. Remaining balance: ₹${invoice.balanceDue.toFixed(2)}.`,
      type: "billing",
      sourceModel: "BillingInvoice",
      sourceId: invoice._id,
      eventKey: `payment-recorded-${invoice._id}-${latestPayment.paymentNo}`
    });

    return res.json({
      message: "Payment recorded successfully",
      invoice
    });

  } catch (error) {
    console.error("Record payment error:", error);

    return res.status(500).json({
      message: "Failed to record payment"
    });
  }
};

// @route GET /api/billing
// @access Admin
export const getInvoices = async (req, res) => {
  try {
    const {
      search = "",
      status = "",
      from = "",
      to = "",
      page = 1,
      limit = 10
    } = req.query;

    const filter = {};

    if (status) {
      const allowedStatuses = [
        "draft",
        "issued",
        "partially_paid",
        "paid",
        "cancelled"
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid invoice status"
        });
      }

      filter.status = status;
    }

    if (from || to) {
      filter.createdAt = {};

      if (from) {
        const fromDate = new Date(from);

        if (Number.isNaN(fromDate.getTime())) {
          return res.status(400).json({
            message: "Invalid start date"
          });
        }

        filter.createdAt.$gte = fromDate;
      }

      if (to) {
        const toDate = new Date(to);

        if (Number.isNaN(toDate.getTime())) {
          return res.status(400).json({
            message: "Invalid end date"
          });
        }

        toDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = toDate;
      }
    }

    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(limit) || 10));

    if (search.trim()) {
      const searchRegex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

      const matchingPatients = await User.find({
        role: "patient",
        $or: [
          { name: searchRegex },
          { mobile: searchRegex }
        ]
      }).select("_id");

      filter.$or = [
        { invoiceNo: searchRegex },
        {
          patient: {
            $in: matchingPatients.map((user) => user._id)
          }
        }
      ];
    }

    const total = await BillingInvoice.countDocuments(filter);

    const invoices = await BillingInvoice.find(filter)
      .populate("patient", "name mobile")
      .populate("doctor", "name")
      .populate("appointment", "appointmentNo appointmentDate")
      .sort({ createdAt: -1 })
      .skip((currentPage - 1) * pageSize)
      .limit(pageSize);

    return res.json({
      invoices,
      pagination: {
        total,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize)
      }
    });

  } catch (error) {
    console.error("Get invoices error:", error);

    return res.status(500).json({
      message: "Failed to load invoices"
    });
  }
};

// @route GET /api/billing/:id
// @access Admin
export const getInvoiceById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid invoice ID"
      });
    }

    const invoice = await BillingInvoice.findById(req.params.id)
      .populate("patient", "name mobile gender")
      .populate("doctor", "name mobile")
      .populate(
        "appointment",
        "appointmentNo appointmentDate appointmentTime"
      )
      .populate("payments.receivedBy", "name");

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found"
      });
    }

    return res.json({ invoice });

  } catch (error) {
    console.error("Get invoice error:", error);

    return res.status(500).json({
      message: "Failed to load invoice"
    });
  }
};
