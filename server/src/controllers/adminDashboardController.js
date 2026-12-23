
import User from "../models/User.js";

export const getAdminDashboardSummary = async (req, res) => {
  try {
    const [
      totalUsers,
      totalPatients,
      totalDoctors,
      totalReceptionists,
      totalLabStaff,
      totalPharmacists
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "patient" }),
      User.countDocuments({ role: "doctor" }),
      User.countDocuments({ role: "receptionist" }),
      User.countDocuments({ role: "lab_staff" }),
      User.countDocuments({ role: "pharmacist" })
    ]);

    res.status(200).json({
      status: "success",
      data: {
        totalUsers,
        totalPatients,
        totalDoctors,
        totalReceptionists,
        totalLabStaff,
        totalPharmacists
      }
    });
  } catch (error) {
    console.error("Admin dashboard error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Unable to load dashboard statistics"
    });
  }
};
