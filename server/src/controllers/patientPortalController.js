import Appointment from "../models/Appointment.js";
import MedicalRecord from "../models/MedicalRecord.js";
import LabRequest from "../models/LabRequest.js";
import Prescription from "../models/Prescription.js";
import BillingInvoice from "../models/BillingInvoice.js";
import User from "../models/User.js";

const patientId = (req) => req.user._id;

// Patient dashboard
export const getPatientDashboard = async (req, res) => {
  try {
    const id = patientId(req);

    const [
      totalAppointments,
      upcomingAppointments,
      completedAppointments,
      medicalRecords,
      labReports,
      prescriptions,
      invoices
    ] = await Promise.all([
      Appointment.countDocuments({ patient: id }),

      Appointment.countDocuments({
        patient: id,
        appointmentDate: {
  $gte: new Date(new Date().setUTCHours(0, 0, 0, 0))
},
        status: { $nin: ["cancelled", "completed", "no_show"] }
      }),

      Appointment.countDocuments({
        patient: id,
        status: "completed"
      }),

      MedicalRecord.countDocuments({
        patient: id,
        status: "completed"
      }),

      LabRequest.countDocuments({
        patient: id,
        status: "completed"
      }),

      Prescription.countDocuments({
        patient: id,
        status: { $ne: "cancelled" }
      }),

      BillingInvoice.find({
        patient: id,
        status: { $in: ["issued", "partially_paid", "paid"] }
      }).select("grandTotal amountPaid balanceDue status")
    ]);

    const totalBilled = invoices.reduce(
      (sum, invoice) => sum + invoice.grandTotal,
      0
    );

    const totalPaid = invoices.reduce(
      (sum, invoice) => sum + invoice.amountPaid,
      0
    );

    const balanceDue = invoices.reduce(
      (sum, invoice) => sum + invoice.balanceDue,
      0
    );

    return res.status(200).json({
      success: true,
      data: {
        totalAppointments,
        upcomingAppointments,
        completedAppointments,
        medicalRecords,
        labReports,
        prescriptions,
        totalInvoices: invoices.length,
        totalBilled,
        totalPaid,
        balanceDue
      }
    });
  } catch (error) {
    console.error("Patient dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load patient dashboard"
    });
  }
};

// Patient appointments
export const getPatientAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({
      patient: patientId(req)
    })
      .populate("doctor", "hospitalId name mobile")
      .sort({ appointmentDate: -1, appointmentTime: -1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      data: appointments
    });
  } catch (error) {
    console.error("Patient appointments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load appointments"
    });
  }
};

// Patient completed medical records
export const getPatientMedicalRecords = async (req, res) => {
  try {
    const records = await MedicalRecord.find({
      patient: patientId(req),
      status: "completed"
    })
      .populate("doctor", "hospitalId name")
      .populate("appointment", "appointmentNo appointmentDate appointmentTime")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: records.length,
      data: records
    });
  } catch (error) {
    console.error("Patient medical records error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load medical records"
    });
  }
};

// Patient completed lab reports
export const getPatientLabReports = async (req, res) => {
  try {
    const reports = await LabRequest.find({
      patient: patientId(req),
      status: "completed"
    })
      .populate("doctor", "hospitalId name")
      .populate("appointment", "appointmentNo appointmentDate")
      .sort({ completedAt: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: reports.length,
      data: reports
    });
  } catch (error) {
    console.error("Patient lab reports error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load lab reports"
    });
  }
};

// Patient prescriptions
export const getPatientPrescriptions = async (req, res) => {
  try {
    const prescriptions = await Prescription.find({
      patient: patientId(req)
    })
      .populate("doctor", "hospitalId name")
      .populate("appointment", "appointmentNo appointmentDate")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: prescriptions.length,
      data: prescriptions
    });
  } catch (error) {
    console.error("Patient prescriptions error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load prescriptions"
    });
  }
};

// Patient billing history
export const getPatientBilling = async (req, res) => {
  try {
    const invoices = await BillingInvoice.find({
      patient: patientId(req),
      status: { $in: ["issued", "partially_paid", "paid"] }
    })
      .populate("doctor", "hospitalId name")
      .populate("appointment", "appointmentNo appointmentDate")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: invoices.length,
      data: invoices
    });
  } catch (error) {
    console.error("Patient billing error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load billing history"
    });
  }
};

// Patient full profile
export const getPatientProfile = async (req, res) => {
  try {
    const user = await User.findOne({
      _id: patientId(req),
      role: "patient",
      isActive: true
    }).select(
      "hospitalId name mobile gender dateOfBirth address bloodGroup emergencyContact"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Patient profile not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error("Patient profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load patient profile"
    });
  }
};