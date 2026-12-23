
import express from "express";

import {
  getAllUsers,
  createStaffUser,
  updateStaffStatus
} from "../controllers/adminUserController.js";

import {
  protect,
  allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, allowRoles("admin"));

router.get("/", getAllUsers);
router.post("/", createStaffUser);
router.patch("/:id/status", updateStaffStatus);

export default router;
