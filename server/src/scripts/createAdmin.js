
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import connectDB from "../config/db.js";
import User from "../models/User.js";
import generateHospitalId from "../utils/generateHospitalId.js";

dotenv.config();

const createAdmin = async () => {
  try {
    await connectDB();

    const mobile = process.env.ADMIN_MOBILE;

    const existingAdmin = await User.findOne({
      mobile
    });

    if (existingAdmin) {
      console.log("Admin account already exists");
      return;
    }

    const password = await bcrypt.hash(
      process.env.ADMIN_PASSWORD,
      10
    );

    const hospitalId = await generateHospitalId("admin");

    const admin = await User.create({
      hospitalId,
      name: process.env.ADMIN_NAME,
      mobile,
      password,
      role: "admin"
    });

    console.log("Admin created successfully");
    console.log("Hospital ID:", admin.hospitalId);
    console.log("Mobile:", admin.mobile);

  } catch (error) {
    console.error("Admin creation failed:", error.message);

  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
