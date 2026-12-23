
import express from "express";

import {
  getMedicines,
  createMedicine,
  updateMedicine,
  updateMedicineStock,
  updateMedicineStatus
} from "../controllers/medicineController.js";

import {
  protect,
  allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.use(allowRoles("admin", "pharmacist"));

router.get("/", getMedicines);
router.post("/", createMedicine);
router.put("/:id", updateMedicine);
router.patch("/:id/stock", updateMedicineStock);
router.patch("/:id/status", updateMedicineStatus);

export default router;
