
import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";

import {
  createLabRequest,
  getDoctorLabRequests,
  getLabRequests,
  updateLabStatus,
  completeLabReport,
  getDoctorLabReports,
  getLabReports
} from "../controllers/labController.js";

const router = express.Router();

router.use(protect);

// Doctor endpoints
router.post(
  "/doctor/requests",
  allowRoles("doctor"),
  createLabRequest
);

router.get(
  "/doctor/requests",
  allowRoles("doctor"),
  getDoctorLabRequests
);

router.get(
  "/doctor/reports",
  allowRoles("doctor"),
  getDoctorLabReports
);

// Laboratory staff endpoints
router.get(
  "/staff/requests",
  allowRoles("lab_staff"),
  getLabRequests
);

router.patch(
  "/staff/requests/:id/status",
  allowRoles("lab_staff"),
  updateLabStatus
);

router.put(
  "/staff/requests/:id/report",
  allowRoles("lab_staff"),
  completeLabReport
);

router.get(
  "/staff/reports",
  allowRoles("lab_staff"),
  getLabReports
);

export default router;
