
import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";
import { getAdminReports } from "../controllers/adminReportsController.js";

const router = express.Router();

router.get(
  "/",
  protect,
  allowRoles("admin"),
  getAdminReports
);

export default router;
