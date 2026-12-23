
import express from "express";

import {
  registerPatient,
  login,
  getMyProfile
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", registerPatient);

router.post("/login", login);

router.get("/me", protect, getMyProfile);

export default router;
