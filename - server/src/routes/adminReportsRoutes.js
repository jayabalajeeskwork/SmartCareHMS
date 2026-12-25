
import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";
import {
  getAdminReportsSummary
} from "../controllers/adminReportsController.js";

const router = express.Router();

router.get(
  "/summary",
  protect,
  allowRoles("admin"),
  getAdminReportsSummary
);

export default router;
