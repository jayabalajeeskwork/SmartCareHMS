import express from "express";
import {
  createPrescription,
  getDoctorPrescriptions,
  getPharmacyPrescriptions,
  dispensePrescription,
  getDispensingHistory
} from "../controllers/prescriptionController.js";

import {
  protect,
  allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Doctor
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

// Pharmacist
router.get(
  "/pharmacy",
  allowRoles("pharmacist"),
  getPharmacyPrescriptions
);

// Dispensing history
router.get(
  "/pharmacy/dispensing-history",
  allowRoles("pharmacist"),
  getDispensingHistory
);

// Dispense prescription
router.post(
  "/pharmacy/:id/dispense",
  allowRoles("pharmacist"),
  dispensePrescription
);

export default router;