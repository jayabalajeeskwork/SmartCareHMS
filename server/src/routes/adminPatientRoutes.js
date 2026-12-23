import express from "express";
import {
  getPatients,
  updatePatient
} from "../controllers/adminPatientController.js";
import {
  protect,
  allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, allowRoles("admin"));

router.get("/", getPatients);
router.patch("/:id", updatePatient);

export default router;