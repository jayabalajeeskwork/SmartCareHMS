
import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";

import {
  getLabTests,
  createLabTest,
  updateLabTest,
  updateLabTestStatus
} from "../controllers/labTestController.js";

const router = express.Router();

router.use(protect);

// Admin and doctor can view the catalog.
// Only admin can manage test names and prices.
router.get("/", allowRoles("admin", "doctor"), getLabTests);

router.post("/", allowRoles("admin"), createLabTest);
router.put("/:id", allowRoles("admin"), updateLabTest);
router.patch("/:id/status", allowRoles("admin"), updateLabTestStatus);

export default router;
