
import express from "express";
import dotenv from "dotenv";
import cors from "cors";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";

import adminDashboardRoutes from "./routes/adminDashboardRoutes.js";
dotenv.config();

import adminUserRoutes from "./routes/adminUserRoutes.js";
import adminPatientRoutes from "./routes/adminPatientRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import adminDoctorRoutes from "./routes/adminDoctorRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";

import doctorLabRoutes from "./routes/doctorLabRoutes.js";
import labRoutes from "./routes/labRoutes.js";
import medicineRoutes from "./routes/medicineRoutes.js";
import prescriptionRoutes from "./routes/prescriptionRoutes.js";
import labTestRoutes from "./routes/labTestRoutes.js";
import billingRoutes from "./routes/billingRoutes.js";
import patientPortalRoutes from "./routes/patientPortalRoutes.js";
import adminReportsRoutes from "./routes/adminReportsRoutes.js";
import adminSettingsRoutes from "./routes/adminSettingsRoutes.js";
import hospitalSettingsRoutes from "./routes/hospitalSettingsRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173"
}));

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "SmartCare HMS API is running",
    status: "success"
  });
});

// Authentication
app.use("/api/auth", authRoutes);

// Admin
app.use("/api/admin", adminDashboardRoutes);
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/admin/patients", adminPatientRoutes);
app.use("/api/admin/doctors", adminDoctorRoutes);
app.use("/api/admin/reports", adminReportsRoutes);

// Appointments
app.use("/api/appointments", appointmentRoutes);

// Doctor
app.use("/api/doctor", doctorRoutes);
app.use("/api/doctor/lab", doctorLabRoutes);

// Laboratory
app.use("/api/lab", labRoutes);
app.use("/api/lab-tests", labTestRoutes);

// Pharmacy
app.use("/api/pharmacy/medicines", medicineRoutes);
app.use("/api/prescriptions", prescriptionRoutes);

// Billing
app.use("/api/billing", billingRoutes);

// Patient Portal
app.use("/api/patient-portal", patientPortalRoutes);

app.use("/api/admin/settings", adminSettingsRoutes);

app.use("/api/admin/settings", hospitalSettingsRoutes);
app.use("/api/notifications", notificationRoutes);
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`SmartCare HMS server running on port ${PORT}`);
  });
};

startServer();
