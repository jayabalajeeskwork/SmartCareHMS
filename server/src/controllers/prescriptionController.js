
import Prescription from "../models/Prescription.js";
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";

const formatPrescription = (prescription) => ({
  _id: prescription._id,
  prescriptionNo: prescription.prescriptionNo,
  appointment: prescription.appointment,
  patient: prescription.patient,
  doctor: prescription.doctor,
  items: prescription.items,
  notes: prescription.notes,
  status: prescription.status,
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

    if (!appointmentId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Appointment and at least one medicine are required."
      });
    }

    if (items.length > 20) {
      return res.status(400).json({
        message: "Maximum 20 medicines are allowed per prescription."
      });
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found or not assigned to you."
      });
    }

    if (!["in_consultation", "completed"].includes(appointment.status)) {
      return res.status(400).json({
        message: "Prescription can only be created during or after consultation."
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
        message: "A prescription already exists for this appointment.",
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

      if (missing || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          message: "Each medicine needs valid details and a positive whole-number quantity."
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
        instructions: String(item.instructions || "").trim()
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

    const populated = await Prescription.findById(prescription._id)
      .populate("patient", "name hospitalId")
      .populate("doctor", "name hospitalId")
      .populate("appointment", "appointmentNo appointmentDate appointmentTime");

    return res.status(201).json({
      message: "Prescription created successfully.",
      prescription: formatPrescription(populated)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A prescription already exists for this appointment."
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
      .populate("appointment", "appointmentNo appointmentDate appointmentTime")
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
      status: { $in: ["pending", "partially_dispensed"] }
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
