import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";

import {
  getPatientDashboard,
  getPatientAppointments,
  getPatientMedicalRecords,
  getPatientLabReports,
  getPatientPrescriptions,
  getPatientBilling,
  getPatientProfile
} from "../controllers/patientPortalController.js";

const router = express.Router();

router.use(protect, allowRoles("patient"));

router.get("/dashboard", getPatientDashboard);
router.get("/appointments", getPatientAppointments);
router.get("/records", getPatientMedicalRecords);
router.get("/lab-reports", getPatientLabReports);
router.get("/prescriptions", getPatientPrescriptions);
router.get("/billing", getPatientBilling);
router.get("/profile", getPatientProfile);

export default router;