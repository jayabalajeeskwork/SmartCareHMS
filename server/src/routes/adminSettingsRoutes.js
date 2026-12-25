import express from "express";

import {
  protect,
  allowRoles
} from "../middleware/authMiddleware.js";

import {
  getHospitalSettings,
  updateHospitalSettings
} from "../controllers/adminSettingsController.js";

const router = express.Router();

router.get(
  "/",
  protect,
  allowRoles("admin"),
  getHospitalSettings
);

router.put(
  "/",
  protect,
  allowRoles("admin"),
  updateHospitalSettings
);

export default router;