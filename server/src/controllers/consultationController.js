import Appointment from "../models/Appointment.js";
import MedicalRecord from "../models/MedicalRecord.js";

export const startConsultation = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found or not assigned to you"
      });
    }

    if (appointment.status === "in_consultation") {
      return res.json({
        success: true,
        message: "Consultation is already in progress",
        appointment
      });
    }

    if (appointment.status !== "checked_in") {
      return res.status(400).json({
        success: false,
        message: "Patient must be checked in before consultation"
      });
    }

    appointment.status = "in_consultation";
    await appointment.save();

    res.json({
      success: true,
      message: "Consultation started successfully",
      appointment
    });
  } catch (error) {
    console.error("Start consultation error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to start consultation"
    });
  }
};

export const getConsultation = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: req.user._id
    }).populate(
      "patient",
      "hospitalId name mobile gender dateOfBirth bloodGroup"
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    const record = await MedicalRecord.findOne({
      appointment: appointment._id,
      doctor: req.user._id
    });

    res.json({
      success: true,
      appointment,
      record
    });
  } catch (error) {
    console.error("Get consultation error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load consultation"
    });
  }
};

export const saveConsultation = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const {
      symptoms,
      clinicalNotes,
      diagnosis,
      treatmentPlan,
      advice,
      followUpDate
    } = req.body;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    if (appointment.status !== "in_consultation") {
      return res.status(400).json({
        success: false,
        message: "Start the consultation before saving clinical details"
      });
    }

    if (followUpDate) {
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(followUpDate);

      if (!validDate || Number.isNaN(Date.parse(followUpDate))) {
        return res.status(400).json({
          success: false,
          message: "Invalid follow-up date"
        });
      }
    }

    const record = await MedicalRecord.findOneAndUpdate(
      {
        appointment: appointment._id,
        doctor: req.user._id
      },
      {
        $set: {
          patient: appointment.patient,
          symptoms: symptoms || "",
          clinicalNotes: clinicalNotes || "",
          diagnosis: diagnosis || "",
          treatmentPlan: treatmentPlan || "",
          advice: advice || "",
          followUpDate: followUpDate || "",
          status: "draft"
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    res.json({
      success: true,
      message: "Consultation saved as draft",
      record
    });
  } catch (error) {
    console.error("Save consultation error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to save consultation"
    });
  }
};

export const completeConsultation = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: req.user._id
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    if (appointment.status !== "in_consultation") {
      return res.status(400).json({
        success: false,
        message: "Consultation is not currently in progress"
      });
    }

    const record = await MedicalRecord.findOne({
      appointment: appointment._id,
      doctor: req.user._id
    });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: "Save the consultation details before completing it"
      });
    }

    if (!record.diagnosis.trim()) {
      return res.status(400).json({
        success: false,
        message: "Diagnosis is required to complete the consultation"
      });
    }

    record.status = "completed";
    await record.save();

    appointment.status = "completed";
    await appointment.save();

    res.json({
      success: true,
      message: "Consultation completed successfully",
      record,
      appointment
    });
  } catch (error) {
    console.error("Complete consultation error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to complete consultation"
    });
  }
};