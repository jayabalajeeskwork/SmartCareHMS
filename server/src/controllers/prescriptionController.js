
import Prescription from "../models/Prescription.js";
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import Medicine from "../models/Medicine.js";
import createNotification from "../utils/createNotification.js";

// =============================================
// FORMAT PRESCRIPTION RESPONSE
// =============================================

const formatPrescription = (prescription) => {
  if (!prescription) return null;

  return {
    _id: prescription._id,
    prescriptionNo: prescription.prescriptionNo,
    appointment: prescription.appointment,
    patient: prescription.patient,
    doctor: prescription.doctor,
    items: prescription.items,
    notes: prescription.notes,
    status: prescription.status,
    dispensingAt: prescription.dispensingAt,
    dispensedAt: prescription.dispensedAt,
    dispensedBy: prescription.dispensedBy,
    createdAt: prescription.createdAt,
    updatedAt: prescription.updatedAt
  };
};

// =============================================
// DOCTOR: CREATE PRESCRIPTION
// =============================================

export const createPrescription = async (req, res) => {
  try {
    const {
      appointmentId,
      items,
      notes = ""
    } = req.body;

    if (
      !appointmentId ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        message:
          "Appointment and at least one medicine are required."
      });
    }

    if (items.length > 20) {
      return res.status(400).json({
        message:
          "Maximum 20 medicines are allowed per prescription."
      });
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({
        message:
          "Appointment not found or not assigned to you."
      });
    }

    if (
      !["in_consultation", "completed"].includes(
        appointment.status
      )
    ) {
      return res.status(400).json({
        message:
          "Prescription can only be created during or after consultation."
      });
    }

    const patient = await User.findOne({
      _id: appointment.patient,
      role: "patient",
      isActive: true
    });

    if (!patient) {
      return res.status(404).json({
        message: "Active patient not found."
      });
    }

    const existing = await Prescription.findOne({
      appointment: appointment._id
    });

    if (existing) {
      return res.status(409).json({
        message:
          "A prescription already exists for this appointment.",
        prescriptionNo: existing.prescriptionNo
      });
    }

    const cleanItems = [];

    for (const item of items) {
      const requiredFields = [
        "medicineName",
        "strength",
        "dosageForm",
        "dosage",
        "frequency",
        "duration"
      ];

      const missing = requiredFields.some(
        (field) => !String(item?.[field] || "").trim()
      );

      const quantity = Number(item?.quantity);

      if (
        missing ||
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        return res.status(400).json({
          message:
            "Each medicine needs valid details and a positive whole-number quantity."
        });
      }

      cleanItems.push({
        medicineName: String(item.medicineName).trim(),
        genericName: String(item.genericName || "").trim(),
        strength: String(item.strength).trim(),
        dosageForm: item.dosageForm,
        dosage: String(item.dosage).trim(),
        frequency: String(item.frequency).trim(),
        duration: String(item.duration).trim(),
        quantity,
        instructions: String(
          item.instructions || ""
        ).trim()
      });
    }

    const prescription = await Prescription.create({
      prescriptionNo: `RX-${Date.now()}`,
      appointment: appointment._id,
      patient: patient._id,
      doctor: req.user._id,
      items: cleanItems,
      notes: String(notes).trim(),
      createdBy: req.user._id
    });

    const populated = await Prescription.findById(
      prescription._id
    )
      .populate("patient", "name hospitalId")
      .populate("doctor", "name hospitalId")
      .populate(
        "appointment",
        "appointmentNo appointmentDate appointmentTime"
      );

    // =========================================
    // NOTIFICATIONS: PRESCRIPTION CREATED
    // =========================================

    // Notify patient
    await createNotification({
      recipient: patient._id,
      title: "New Prescription",
      message: `Dr. ${req.user.name} has created prescription ${prescription.prescriptionNo} for you.`,
      type: "prescription",
      sourceModel: "Prescription",
      sourceId: prescription._id,
      eventKey: `prescription-created-patient-${prescription._id}`
    });

    // Find active pharmacists
    const pharmacists = await User.find({
      role: "pharmacist",
      isActive: true
    }).select("_id");

    // Notify all active pharmacists
    await Promise.all(
      pharmacists.map((pharmacist) =>
        createNotification({
          recipient: pharmacist._id,
          title: "New Prescription Available",
          message: `Prescription ${prescription.prescriptionNo} is ready for dispensing.`,
          type: "prescription",
          sourceModel: "Prescription",
          sourceId: prescription._id,
          eventKey: `prescription-created-pharmacist-${prescription._id}-${pharmacist._id}`
        })
      )
    );

    return res.status(201).json({
      message: "Prescription created successfully.",
      prescription: formatPrescription(populated)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "A prescription already exists for this appointment."
      });
    }

    console.error("Create prescription error:", error);

    return res.status(500).json({
      message: "Unable to create prescription."
    });
  }
};

// =============================================
// DOCTOR: VIEW OWN PRESCRIPTIONS
// =============================================

export const getDoctorPrescriptions = async (req, res) => {
  try {
    const prescriptions = await Prescription.find({
      doctor: req.user._id
    })
      .populate("patient", "name hospitalId")
      .populate(
        "appointment",
        "appointmentNo appointmentDate appointmentTime"
      )
      .sort({ createdAt: -1 });

    return res.json({
      count: prescriptions.length,
      prescriptions
    });
  } catch (error) {
    console.error("Doctor prescriptions error:", error);

    return res.status(500).json({
      message: "Unable to fetch prescriptions."
    });
  }
};

// =============================================
// PHARMACIST: ACTIVE PRESCRIPTIONS
// =============================================

export const getPharmacyPrescriptions = async (req, res) => {
  try {
    const filter = {
      status: {
        $in: ["pending", "partially_dispensed"]
      }
    };

    if (req.query.status === "pending") {
      filter.status = "pending";
    }

    if (req.query.status === "partially_dispensed") {
      filter.status = "partially_dispensed";
    }

    const prescriptions = await Prescription.find(filter)
      .populate("patient", "name hospitalId")
      .populate("doctor", "name hospitalId")
      .populate(
        "appointment",
        "appointmentNo appointmentDate appointmentTime"
      )
      .sort({ createdAt: -1 });

    return res.json({
      count: prescriptions.length,
      prescriptions
    });
  } catch (error) {
    console.error("Pharmacy prescriptions error:", error);

    return res.status(500).json({
      message: "Unable to fetch pharmacy prescriptions."
    });
  }
};

// =============================================
// PHARMACIST: DISPENSE PRESCRIPTION
// =============================================

export const dispensePrescription = async (req, res) => {
  const { id } = req.params;
  const requestedItems = req.body?.items;

  const stockChanges = [];

  let originalStatus = null;
  let claimed = false;
  let prescriptionSaved = false;

  // -------------------------------------------
  // Restore deducted stock if prescription
  // has not been saved successfully.
  // -------------------------------------------

  const restoreStock = async () => {
    const rollbackErrors = [];

    for (const change of [...stockChanges].reverse()) {
      try {
        const restored = await Medicine.updateOne(
          {
            _id: change.medicineId,
            quantity: { $gte: 0 }
          },
          {
            $inc: {
              quantity: change.quantity
            }
          }
        );

        if (restored.modifiedCount !== 1) {
          throw new Error(
            `Unable to restore batch ${change.medicineId}`
          );
        }

        // Remove only after successful restoration.
        const index = stockChanges.indexOf(change);

        if (index !== -1) {
          stockChanges.splice(index, 1);
        }
      } catch (error) {
        rollbackErrors.push(error.message);
      }
    }

    if (rollbackErrors.length > 0) {
      throw new Error(rollbackErrors.join("; "));
    }
  };

  try {
    if (
      requestedItems !== undefined &&
      !Array.isArray(requestedItems)
    ) {
      return res.status(400).json({
        message: "Invalid dispensing items."
      });
    }

    // -----------------------------------------
    // Find prescription
    // -----------------------------------------

    const existing = await Prescription.findById(id);

    if (!existing) {
      return res.status(404).json({
        message: "Prescription not found."
      });
    }

    if (
      !["pending", "partially_dispensed"].includes(
        existing.status
      )
    ) {
      return res.status(400).json({
        message: "This prescription cannot be dispensed."
      });
    }

    originalStatus = existing.status;

    // -----------------------------------------
    // Claim prescription
    // Prevent simultaneous dispensing
    // -----------------------------------------

    const prescription = await Prescription.findOneAndUpdate(
      {
        _id: id,
        status: originalStatus
      },
      {
        $set: {
          status: "dispensing",
          dispensingAt: new Date()
        }
      },
      { new: true }
    );

    if (!prescription) {
      return res.status(409).json({
        message:
          "Prescription is already being processed. Refresh and try again."
      });
    }

    claimed = true;

    // -----------------------------------------
    // Selected prescription items
    // -----------------------------------------

    const selectedItems =
      requestedItems === undefined
        ? prescription.items.map((item) => ({
            prescriptionItemId: item._id.toString(),
            quantity:
              item.quantity - item.dispensedQuantity
          }))
        : requestedItems;

    if (
      selectedItems.length === 0 ||
      selectedItems.length > prescription.items.length
    ) {
      throw new Error(
        "Select valid prescription medicines to dispense."
      );
    }

    const seenItems = new Set();

    // Use calendar-day expiry validation.
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // -----------------------------------------
    // Process each selected medicine
    // -----------------------------------------

    for (const selected of selectedItems) {
      if (!selected || typeof selected !== "object") {
        throw new Error("Invalid dispensing item.");
      }

      const itemId = String(
        selected.prescriptionItemId || ""
      );

      const quantity = Number(selected.quantity);

      if (
        !itemId ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        throw new Error(
          "Invalid prescription item or quantity."
        );
      }

      if (seenItems.has(itemId)) {
        throw new Error(
          "Duplicate prescription item selected."
        );
      }

      seenItems.add(itemId);

      const item = prescription.items.id(itemId);

      if (!item) {
        throw new Error(
          "Prescription medicine not found."
        );
      }

      const remaining =
        item.quantity - item.dispensedQuantity;

      if (remaining <= 0) {
        throw new Error(
          `${item.medicineName} is already fully dispensed.`
        );
      }

      if (quantity > remaining) {
        throw new Error(
          `Only ${remaining} units remain prescribed for ${item.medicineName}.`
        );
      }

      // ---------------------------------------
      // Find matching active medicine batches
      // ---------------------------------------

      const batches = await Medicine.find({
        medicineName: item.medicineName,
        strength: item.strength,
        dosageForm: item.dosageForm,
        isActive: true,
        expiryDate: { $gte: today },
        quantity: { $gt: 0 }
      }).sort({
        expiryDate: 1,
        createdAt: 1
      });

      let pendingQuantity = quantity;

      // ---------------------------------------
      // FEFO: First Expiry, First Out
      // ---------------------------------------

      for (const batch of batches) {
        if (pendingQuantity <= 0) {
          break;
        }

        const available = Math.min(
          batch.quantity,
          pendingQuantity
        );

        const updatedBatch = await Medicine.findOneAndUpdate(
          {
            _id: batch._id,
            quantity: { $gte: available },
            isActive: true,
            expiryDate: { $gte: today }
          },
          {
            $inc: {
              quantity: -available
            }
          },
          { new: true }
        );

        if (!updatedBatch) {
          continue;
        }

        // Record deduction for rollback.
        stockChanges.push({
          medicineId: batch._id,
          quantity: available
        });

        // Save actual batch-level dispensing details.
        item.dispensingRecords.push({
          medicine: batch._id,
          batchNumber: batch.batchNumber,
          quantity: available,
          unitPrice: batch.unitPrice,
          dispensedAt: new Date(),
          dispensedBy: req.user._id
        });

        pendingQuantity -= available;
      }

      if (pendingQuantity > 0) {
        throw new Error(
          `Insufficient unexpired stock for ${item.medicineName}.`
        );
      }

      item.dispensedQuantity += quantity;
    }

    // -----------------------------------------
    // Calculate prescription status
    // -----------------------------------------

    const allDispensed = prescription.items.every(
      (item) =>
        item.dispensedQuantity >= item.quantity
    );

    const hasDispensedItems = prescription.items.some(
      (item) => item.dispensedQuantity > 0
    );

    prescription.status = allDispensed
      ? "dispensed"
      : hasDispensedItems
      ? "partially_dispensed"
      : "pending";

    prescription.dispensingAt = null;

    prescription.dispensedAt = allDispensed
      ? new Date()
      : null;

    prescription.dispensedBy = req.user._id;

    // -----------------------------------------
    // Save prescription
    // -----------------------------------------

    await prescription.save();

    // Mark saved BEFORE notification or population work.
    prescriptionSaved = true;

    // =========================================
    // NOTIFICATIONS: PRESCRIPTION DISPENSED
    // =========================================

    const dispensingEventKey =
      `prescription-dispensed-${prescription._id}-${prescription.updatedAt.getTime()}`;

    // Notify patient
    await createNotification({
      recipient: prescription.patient,
      title: allDispensed
        ? "Prescription Dispensed"
        : "Prescription Partially Dispensed",
      message: allDispensed
        ? `Your prescription ${prescription.prescriptionNo} has been fully dispensed.`
        : `Your prescription ${prescription.prescriptionNo} has been partially dispensed.`,
      type: "prescription",
      sourceModel: "Prescription",
      sourceId: prescription._id,
      eventKey: `${dispensingEventKey}-patient`
    });

    // Notify doctor
    await createNotification({
      recipient: prescription.doctor,
      title: allDispensed
        ? "Prescription Fully Dispensed"
        : "Prescription Partially Dispensed",
      message: `Prescription ${prescription.prescriptionNo} has been ${
        allDispensed ? "fully" : "partially"
      } dispensed.`,
      type: "prescription",
      sourceModel: "Prescription",
      sourceId: prescription._id,
      eventKey: `${dispensingEventKey}-doctor`
    });

    // -----------------------------------------
    // Populate response
    // -----------------------------------------

    const populated = await Prescription.findById(
      prescription._id
    )
      .populate("patient", "name hospitalId")
      .populate("doctor", "name hospitalId")
      .populate(
        "appointment",
        "appointmentNo appointmentDate appointmentTime"
      )
      .populate("dispensedBy", "name hospitalId");

    return res.status(200).json({
      message: allDispensed
        ? "Prescription fully dispensed successfully."
        : "Prescription partially dispensed successfully.",
      prescription: formatPrescription(populated)
    });
  } catch (error) {
    console.error("Dispense prescription error:", error);

    // -----------------------------------------
    // Do not rollback after successful save
    // -----------------------------------------

    if (prescriptionSaved) {
      return res.status(500).json({
        message:
          "Dispensing was saved successfully, but the response could not be prepared. Refresh the dispensing history."
      });
    }

    // -----------------------------------------
    // Rollback stock and prescription claim
    // -----------------------------------------

    try {
      await restoreStock();

      if (claimed) {
        const reset = await Prescription.findOneAndUpdate(
          {
            _id: id,
            status: "dispensing"
          },
          {
            $set: {
              status: originalStatus,
              dispensingAt: null
            }
          }
        );

        if (!reset) {
          throw new Error(
            "Unable to reset prescription dispensing status."
          );
        }
      }
    } catch (rollbackError) {
      console.error(
        "Dispensing rollback failed. Manual reconciliation required:",
        rollbackError
      );

      return res.status(500).json({
        message:
          "Dispensing failed and stock rollback needs manual reconciliation. Check inventory before retrying."
      });
    }

    return res.status(400).json({
      message:
        error.message || "Unable to dispense prescription."
    });
  }
};

// =============================================
// PHARMACIST: DISPENSING HISTORY
// =============================================

export const getDispensingHistory = async (req, res) => {
  try {
    const prescriptions = await Prescription.find({
      status: {
        $in: ["dispensed", "partially_dispensed"]
      },
      "items.dispensingRecords.0": {
        $exists: true
      }
    })
      .populate("patient", "name hospitalId")
      .populate("doctor", "name hospitalId")
      .populate("dispensedBy", "name hospitalId")
      .populate(
        "appointment",
        "appointmentNo appointmentDate appointmentTime"
      )
      .populate(
        "items.dispensingRecords.medicine",
        "medicineName strength dosageForm batchNumber unitPrice"
      )
      .populate(
        "items.dispensingRecords.dispensedBy",
        "name hospitalId"
      )
      .sort({
        dispensedAt: -1,
        updatedAt: -1
      });

    return res.json({
      count: prescriptions.length,
      prescriptions: prescriptions.map(formatPrescription)
    });
  } catch (error) {
    console.error("Dispensing history error:", error);

    return res.status(500).json({
      message: "Unable to fetch dispensing history."
    });
  }
};
