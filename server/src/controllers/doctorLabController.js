
import LabRequest from "../models/LabRequest.js";
import Appointment from "../models/Appointment.js";

export const createLabRequest = async (req, res) => {
  try {
    const { appointmentId, tests } = req.body;

    if (!appointmentId || !Array.isArray(tests) || tests.length === 0) {
      return res.status(400).json({
        message: "Appointment and at least one test are required",
      });
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: req.user._id,
    });

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found or access denied",
      });
    }

    if (appointment.status !== "in_consultation") {
      return res.status(400).json({
        message: "Lab requests can only be created during consultation",
      });
    }

    const cleanTests = tests
      .filter((test) => test.testName?.trim())
      .map((test) => ({
        testName: test.testName.trim(),
        instructions: test.instructions?.trim() || "",
      }));

    if (cleanTests.length === 0) {
      return res.status(400).json({
        message: "Enter at least one valid test",
      });
    }

    const requestNo = `LAB-${Date.now()}`;

    const labRequest = await LabRequest.create({
      requestNo,
      appointment: appointment._id,
      patient: appointment.patient,
      doctor: req.user._id,
      requestedBy: req.user._id,
      tests: cleanTests,
    });

    const populated = await LabRequest.findById(labRequest._id)
      .populate("patient", "hospitalId name")
      .populate("doctor", "hospitalId name");

    return res.status(201).json({
      message: "Laboratory request created successfully",
      labRequest: populated,
    });
  } catch (error) {
    console.error("Create lab request:", error);
    return res.status(500).json({
      message: "Failed to create laboratory request",
    });
  }
};

export const getDoctorLabRequests = async (req, res) => {
  try {
    const requests = await LabRequest.find({
      doctor: req.user._id,
    })
      .populate("patient", "hospitalId name mobile")
      .sort({ createdAt: -1 });

    return res.json({ labRequests: requests });
  } catch (error) {
    console.error("Get doctor lab requests:", error);
    return res.status(500).json({
      message: "Failed to load laboratory requests",
    });
  }
};
