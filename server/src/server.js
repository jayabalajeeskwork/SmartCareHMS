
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

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminDashboardRoutes);
app.use("/api/admin/users", adminUserRoutes);
app.use("/api/admin/patients", adminPatientRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/admin/doctors", adminDoctorRoutes);
app.use("/api/doctor", doctorRoutes);

app.use("/api/doctor/lab", doctorLabRoutes);
app.use("/api/lab", labRoutes);
app.use("/api/pharmacy/medicines", medicineRoutes);

app.use("/api/prescriptions", prescriptionRoutes);

app.use("/api/billing", billingRoutes);

app.use("/api/lab-tests", labTestRoutes);
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`SmartCare HMS server running on port ${PORT}`);
  });
};

startServer();
