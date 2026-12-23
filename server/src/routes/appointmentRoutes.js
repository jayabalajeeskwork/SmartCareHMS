
import express from "express";

import {
  createAppointment,
  getAppointments,
  updateAppointmentStatus,
  getAppointmentDoctors,
  getAppointmentPatients
} from "../controllers/appointmentController.js";

import {
  protect,
  allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All appointment routes require authentication
router.use(protect);

// Get active patients for booking
router.get(
  "/patients",
  allowRoles("admin", "receptionist"),
  getAppointmentPatients
);

// Get active doctors for booking
router.get(
  "/doctors",
  allowRoles("admin", "receptionist"),
  getAppointmentDoctors
);

// Create appointment
router.post(
  "/",
  allowRoles("admin", "receptionist"),
  createAppointment
);

// Get appointments
router.get(
  "/",
  allowRoles("admin", "receptionist", "doctor", "patient"),
  getAppointments
);

// Update appointment status
router.patch(
  "/:id/status",
  allowRoles("admin", "receptionist", "doctor", "patient"),
  updateAppointmentStatus
);

export default router;
