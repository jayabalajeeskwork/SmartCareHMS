
import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";
import {
  getAdminDashboardSummary
} from "../controllers/adminDashboardController.js";

const router = express.Router();

router.get(
  "/summary",
  protect,
  allowRoles("admin"),
  getAdminDashboardSummary
);

export default router;
