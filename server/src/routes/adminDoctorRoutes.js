
import express from "express";

import {
  getDoctors,
  getDoctorProfile,
  saveDoctorProfile
} from "../controllers/adminDoctorController.js";

import {
  protect,
  allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(allowRoles("admin"));

router.get("/", getDoctors);

router.get("/:id", getDoctorProfile);

router.put("/:id/profile", saveDoctorProfile);

export default router;
