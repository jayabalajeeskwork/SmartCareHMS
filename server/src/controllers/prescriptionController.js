
import Prescription from "../models/Prescription.js";
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import Medicine from "../models/Medicine.js";

const formatPrescription = (prescription) => ({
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
  createdAt: prescription.createdAt
});

// DOCTOR: Create prescription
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
        (field) => !String(item[field] || "").trim()
      );

      const quantity = Number(item.quantity);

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

// DOCTOR: View own prescriptions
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
      prescriptions
    });
  } catch (error) {
    console.error("Doctor prescriptions error:", error);

    return res.status(500).json({
      message: "Unable to fetch prescriptions."
    });
  }
};

// PHARMACIST: View prescriptions available for dispensing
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
      prescriptions
    });
  } catch (error) {
    console.error("Pharmacy prescriptions error:", error);

    return res.status(500).json({
      message: "Unable to fetch pharmacy prescriptions."
    });
  }
};

// PHARMACIST: Dispense prescription and deduct medicine stock
export const dispensePrescription = async (req, res) => {
  const { id } = req.params;
  const requestedItems = req.body.items;

  const stockChanges = [];
  let originalStatus = null;
  let claimed = false;

  const restoreStock = async () => {
    for (const change of [...stockChanges].reverse()) {
      const restored = await Medicine.updateOne(
        { _id: change.medicineId },
        {
          $inc: {
            quantity: change.quantity
          }
        }
      );

      if (restored.modifiedCount !== 1) {
        throw new Error(
          `Unable to restore stock for batch ${change.medicineId}`
        );
      }
    }

    stockChanges.length = 0;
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
        message:
          "This prescription cannot be dispensed."
      });
    }

    originalStatus = existing.status;

    // Claim prescription to prevent simultaneous dispensing.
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

    // Expiry is evaluated by calendar day, so a batch remains
    // eligible throughout its printed expiry date.
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const selected of selectedItems) {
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

      // Find active, unexpired batches matching the prescription.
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

      // FEFO: deduct from the earliest-expiring batch first.
      for (const batch of batches) {
        if (pendingQuantity <= 0) {
          break;
        }

        const available = Math.min(
          batch.quantity,
          pendingQuantity
        );

        // Atomic deduction prevents negative stock.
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

        stockChanges.push({
          medicineId: batch._id,
          quantity: available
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

    await prescription.save();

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

    try {
      // Compensating stock rollback.
      await restoreStock();

      if (claimed) {
        await Prescription.findOneAndUpdate(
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
      }
    } catch (rollbackError) {
      console.error(
        "Dispensing rollback failed. Manual reconciliation required:",
        rollbackError
      );
    }

    return res.status(400).json({
      message:
        error.message || "Unable to dispense prescription."
    });
  }
};
