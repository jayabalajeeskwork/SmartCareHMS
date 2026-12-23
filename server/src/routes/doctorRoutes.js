import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";

import {
  getDoctorDashboard,
  getDoctorAppointments
} from "../controllers/doctorController.js";

import {
  startConsultation,
  getConsultation,
  saveConsultation,
  completeConsultation
} from "../controllers/consultationController.js";

const router = express.Router();

router.use(protect, allowRoles("doctor"));

router.get("/dashboard", getDoctorDashboard);
router.get("/appointments", getDoctorAppointments);

router.post(
  "/consultations/:appointmentId/start",
  startConsultation
);

router.get(
  "/consultations/:appointmentId",
  getConsultation
);

router.put(
  "/consultations/:appointmentId",
  saveConsultation
);

router.post(
  "/consultations/:appointmentId/complete",
  completeConsultation
);

export default router;