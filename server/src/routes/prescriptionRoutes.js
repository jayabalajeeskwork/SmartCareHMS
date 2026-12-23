
import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";

import {
  createPrescription,
  getDoctorPrescriptions,
  getPharmacyPrescriptions
} from "../controllers/prescriptionController.js";

const router = express.Router();

router.use(protect);

// Doctor APIs
router.post(
  "/doctor",
  allowRoles("doctor"),
  createPrescription
);

router.get(
  "/doctor",
  allowRoles("doctor"),
  getDoctorPrescriptions
);

// Pharmacist APIs
router.get(
  "/pharmacy",
  allowRoles("pharmacist"),
  getPharmacyPrescriptions
);

export default router;
