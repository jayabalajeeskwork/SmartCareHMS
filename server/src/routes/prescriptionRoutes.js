
import express from "express";
import {
  protect,
  allowRoles
} from "../middleware/authMiddleware.js";

import {
  createPrescription,
  getDoctorPrescriptions,
  getPharmacyPrescriptions,
  dispensePrescription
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

router.post(
  "/pharmacy/:id/dispense",
  allowRoles("pharmacist"),
  dispensePrescription
);

export default router;
