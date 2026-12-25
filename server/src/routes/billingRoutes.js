
import express from "express";

import {
  protect,
  allowRoles
} from "../middleware/authMiddleware.js";

import {
  generateInvoice,
  issueInvoice,
  recordPayment,
  getInvoices,
  getInvoiceById
} from "../controllers/billingController.js";

const router = express.Router();

router.use(protect);
router.use(allowRoles("admin"));

// Generate or refresh a draft invoice
router.post("/generate/:appointmentId", generateInvoice);

// List and view invoices
router.get("/", getInvoices);
router.get("/:id", getInvoiceById);

// Issue invoice
router.patch("/:id/issue", issueInvoice);

// Record payment
router.post("/:id/payments", recordPayment);

export default router;
