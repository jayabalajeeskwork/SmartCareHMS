
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import createNotification from "../utils/createNotification.js";

// Generate appointment number
const generateAppointmentNo = () => {
  return `APT-${Date.now()}`;
};

// Create appointment
export const createAppointment = async (req, res) => {
  try {
    // Verify logged-in user
    if (!req.user?._id) {
      return res.status(401).json({
        message: "Authentication required. Please log in again."
      });
    }

    const {
      patientId,
      doctorId,
      appointmentDate,
      appointmentTime,
      reason
    } = req.body;

    if (
      !patientId ||
      !doctorId ||
      !appointmentDate ||
      !appointmentTime ||
      !reason?.trim()
    ) {
      return res.status(400).json({
        message: "Please provide all required appointment details"
      });
    }

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(appointmentTime)) {
      return res.status(400).json({
        message: "Invalid appointment time"
      });
    }

    // Validate patient
    const patient = await User.findOne({
      _id: patientId,
      role: "patient",
      isActive: true
    });

    if (!patient) {
      return res.status(404).json({
        message: "Active patient not found"
      });
    }

    // Validate doctor
    const doctor = await User.findOne({
      _id: doctorId,
      role: "doctor",
      isActive: true
    });

    if (!doctor) {
      return res.status(404).json({
        message: "Active doctor not found"
      });
    }

    // Validate date
    if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
      return res.status(400).json({
        message: "Invalid appointment date"
      });
    }

    const date = new Date(`${appointmentDate}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== appointmentDate
    ) {
      return res.status(400).json({
        message: "Invalid appointment date"
      });
    }

    // Prevent past appointments
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (date < today) {
      return res.status(400).json({
        message: "Appointment date cannot be in the past"
      });
    }

    // Check doctor availability
    const bookingFilter = {
      appointmentDate: date,
      appointmentTime,
      status: {
        $nin: ["cancelled", "no_show"]
      }
    };

    const doctorBooking = await Appointment.findOne({
      ...bookingFilter,
      doctor: doctorId
    });

    if (doctorBooking) {
      return res.status(409).json({
        message: "Doctor already has an appointment at this time"
      });
    }

    // Check patient availability
    const patientBooking = await Appointment.findOne({
      ...bookingFilter,
      patient: patientId
    });

    if (patientBooking) {
      return res.status(409).json({
        message: "Patient already has an appointment at this time"
      });
    }

    // Create appointment
    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patient: patientId,
      doctor: doctorId,
      appointmentDate: date,
      appointmentTime,
      reason: reason.trim(),
      createdBy: req.user._id
    });

    const populatedAppointment = await Appointment.findById(
      appointment._id
    )
      .populate("patient", "hospitalId name mobile")
      .populate("doctor", "hospitalId name mobile")
      .populate("createdBy", "hospitalId name role");

    // Notification: Doctor
    await createNotification({
      recipient: appointment.doctor,
      title: "New Appointment",
      message: `A new appointment ${appointment.appointmentNo} has been scheduled for ${patient.name}.`,
      type: "appointment",
      sourceModel: "Appointment",
      sourceId: appointment._id,
      eventKey: `appointment-created-doctor-${appointment._id}`
    });

    // Notification: Patient
    await createNotification({
      recipient: appointment.patient,
      title: "Appointment Booked",
      message: `Your appointment ${appointment.appointmentNo} has been successfully scheduled with Dr. ${doctor.name}.`,
      type: "appointment",
      sourceModel: "Appointment",
      sourceId: appointment._id,
      eventKey: `appointment-created-patient-${appointment._id}`
    });

    return res.status(201).json({
      message: "Appointment created successfully",
      data: populatedAppointment
    });

  } catch (error) {
    console.error("Create appointment error:", error);

    return res.status(500).json({
      message: "Unable to create appointment"
    });
  }
};

// Get appointments according to logged-in role
export const getAppointments = async (req, res) => {
  try {
    const { date, status, search } = req.query;

    const query = {};

    if (req.user.role === "doctor") {
      query.doctor = req.user._id;
    }

    if (req.user.role === "patient") {
      query.patient = req.user._id;
    }

    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({
          message: "Invalid date filter"
        });
      }

      const start = new Date(`${date}T00:00:00.000Z`);

      if (
        Number.isNaN(start.getTime()) ||
        start.toISOString().slice(0, 10) !== date
      ) {
        return res.status(400).json({
          message: "Invalid date filter"
        });
      }

      const end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 1);

      query.appointmentDate = {
        $gte: start,
        $lt: end
      };
    }

    if (status) {
      query.status = status;
    }

    let appointments = await Appointment.find(query)
      .populate("patient", "hospitalId name mobile")
      .populate("doctor", "hospitalId name mobile")
      .populate("createdBy", "hospitalId name role")
      .sort({
        appointmentDate: 1,
        appointmentTime: 1
      });

    if (
      search?.trim() &&
      ["admin", "receptionist"].includes(req.user.role)
    ) {
      const searchText = search.trim().toLowerCase();

      appointments = appointments.filter((item) =>
        [
          item.appointmentNo,
          item.patient?.name,
          item.patient?.hospitalId,
          item.patient?.mobile,
          item.doctor?.name,
          item.doctor?.hospitalId,
          item.doctor?.mobile
        ].some((value) =>
          String(value || "").toLowerCase().includes(searchText)
        )
      );
    }

    return res.status(200).json({
      count: appointments.length,
      data: appointments
    });

  } catch (error) {
    console.error("Get appointments error:", error);

    return res.status(500).json({
      message: "Unable to load appointments"
    });
  }
};

// Update appointment status
export const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "checked_in",
      "in_consultation",
      "completed",
      "cancelled",
      "no_show"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid appointment status"
      });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found"
      });
    }

    const role = req.user.role;

    if (
      role === "doctor" &&
      appointment.doctor.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "You can only update your own appointments"
      });
    }

    if (
      role === "patient" &&
      appointment.patient.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "You cannot access this appointment"
      });
    }

    if (role === "patient" && status !== "cancelled") {
      return res.status(403).json({
        message: "Patients can only cancel their appointments"
      });
    }

    if (
      ["admin", "receptionist"].includes(role) &&
      !["checked_in", "cancelled", "no_show"].includes(status)
    ) {
      return res.status(403).json({
        message: "You cannot set this appointment status"
      });
    }

    if (
      role === "doctor" &&
      !["in_consultation", "completed", "no_show"].includes(status)
    ) {
      return res.status(403).json({
        message: "You cannot set this appointment status"
      });
    }

    if (
      ["completed", "cancelled", "no_show"].includes(appointment.status)
    ) {
      return res.status(400).json({
        message: "This appointment is already closed"
      });
    }

    // Preserve previous status for notification event tracking
    const previousStatus = appointment.status;

    appointment.status = status;
    await appointment.save();

    // Notification messages
    const statusMessage = {
      checked_in: "has checked in.",
      in_consultation: "is now in consultation.",
      completed: "has been completed.",
      cancelled: "has been cancelled.",
      no_show: "has been marked as no-show."
    };

    // Notify the other appointment participant
    const notificationRecipients = [
      {
        id: appointment.patient,
        role: "patient"
      },
      {
        id: appointment.doctor,
        role: "doctor"
      }
    ];

    for (const recipient of notificationRecipients) {
      // Do not notify the person who performed the action
      if (
        recipient.id.toString() === req.user._id.toString()
      ) {
        continue;
      }

      await createNotification({
        recipient: recipient.id,
        title: "Appointment Status Updated",
        message: `${appointment.appointmentNo} ${statusMessage[status]}`,
        type: "appointment",
        sourceModel: "Appointment",
        sourceId: appointment._id,
        eventKey: `appointment-status-${appointment._id}-${previousStatus}-${status}-${recipient.role}`
      });
    }

    const updated = await Appointment.findById(appointment._id)
      .populate("patient", "hospitalId name mobile")
      .populate("doctor", "hospitalId name mobile")
      .populate("createdBy", "hospitalId name role");

    return res.status(200).json({
      message: "Appointment status updated successfully",
      data: updated
    });

  } catch (error) {
    console.error("Update appointment error:", error);

    return res.status(500).json({
      message: "Unable to update appointment"
    });
  }
};

// Get active doctors
export const getAppointmentDoctors = async (req, res) => {
  try {
    const doctors = await User.find({
      role: "doctor",
      isActive: true
    })
      .select("hospitalId name mobile")
      .sort({ name: 1 });

    return res.status(200).json({
      data: doctors
    });

  } catch (error) {
    console.error("Get doctors error:", error);

    return res.status(500).json({
      message: "Unable to load doctors"
    });
  }
};

// Get active patients
export const getAppointmentPatients = async (req, res) => {
  try {
    const patients = await User.find({
      role: "patient",
      isActive: true
    })
      .select("hospitalId name mobile")
      .sort({ name: 1 });

    return res.status(200).json({
      data: patients
    });

  } catch (error) {
    console.error("Get patients error:", error);

    return res.status(500).json({
      message: "Unable to load patients"
    });
  }
};
