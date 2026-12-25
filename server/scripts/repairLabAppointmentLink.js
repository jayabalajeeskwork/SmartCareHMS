
import "dotenv/config";
import mongoose from "mongoose";

import Appointment from "../src/models/Appointment.js";
import LabRequest from "../src/models/LabRequest.js";

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const request = await LabRequest.findOne({
      requestNo: "LAB-1798173678412"
    });

    const appointment = await Appointment.findOne({
      appointmentNo: "APT-1798173488243"
    });

    if (!request || !appointment) {
      throw new Error("Lab request or appointment not found.");
    }

    if (
      String(request.patient) !== String(appointment.patient) ||
      String(request.doctor) !== String(appointment.doctor)
    ) {
      throw new Error(
        "Patient or doctor mismatch. No changes made."
      );
    }

    console.log("Lab Request:", request.requestNo);
    console.log("Current Appointment ID:", request.appointment);
    console.log("Intended Appointment:", appointment.appointmentNo);
    console.log("Intended Appointment ID:", appointment._id);

    if (String(request.appointment) === String(appointment._id)) {
      console.log("Linkage is already correct. No changes needed.");
      return;
    }

    if (request.status !== "completed") {
      throw new Error(
        "Request is not completed. No changes made."
      );
    }

    request.appointment = appointment._id;
    await request.save();

    console.log("Lab request appointment linkage corrected.");
  } catch (error) {
    console.error("Repair failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
