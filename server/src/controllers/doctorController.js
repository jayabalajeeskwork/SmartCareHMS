import Appointment from "../models/Appointment.js";
import MedicalRecord from "../models/MedicalRecord.js";

const getToday = () => {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export const getDoctorDashboard = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const today = getToday();

    const appointments = await Appointment.find({
      doctor: doctorId,
      appointmentDate: today
    })
      .populate("patient", "hospitalId name mobile gender dateOfBirth")
      .sort({ appointmentTime: 1 });

    const totalAppointments = appointments.length;

    const scheduled = appointments.filter(
      (item) => item.status === "scheduled"
    ).length;

    const checkedIn = appointments.filter(
      (item) => item.status === "checked_in"
    ).length;

    const inConsultation = appointments.filter(
      (item) => item.status === "in_consultation"
    ).length;

    const completed = appointments.filter(
      (item) => item.status === "completed"
    ).length;

    const pending = appointments.filter(
      (item) =>
        item.status === "scheduled" ||
        item.status === "checked_in" ||
        item.status === "in_consultation"
    ).length;

    res.json({
      success: true,
      summary: {
        totalAppointments,
        scheduled,
        checkedIn,
        inConsultation,
        completed,
        pending
      },
      appointments
    });
  } catch (error) {
    console.error("Doctor dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load doctor dashboard"
    });
  }
};

export const getDoctorAppointments = async (req, res) => {
  try {
    const filter = {
      doctor: req.user._id
    };

    if (req.query.date) {
      filter.appointmentDate = req.query.date;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const appointments = await Appointment.find(filter)
      .populate("patient", "hospitalId name mobile gender dateOfBirth")
      .sort({ appointmentDate: -1, appointmentTime: 1 });

    res.json({
      success: true,
      appointments
    });
  } catch (error) {
    console.error("Doctor appointments error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load appointments"
    });
  }
};