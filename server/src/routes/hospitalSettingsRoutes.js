import express from "express";

import {
  getHospitalSettings,
  updateHospitalSettings
} from "../controllers/hospitalSettingsController.js";

import {
  protect,
  allowRoles
} from "../middleware/authMiddleware.js";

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