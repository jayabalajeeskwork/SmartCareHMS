
import express from "express";
import {
  createLabRequest,
  getDoctorLabRequests,
} from "../controllers/doctorLabController.js";
import { protect, allowRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, allowRoles("doctor"));

router.post("/requests", createLabRequest);
router.get("/requests", getDoctorLabRequests);

export default router;
