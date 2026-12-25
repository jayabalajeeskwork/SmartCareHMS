
import mongoose from "mongoose";

import LabRequest from "../models/LabRequest.js";
import LabTest from "../models/LabTest.js";
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import createNotification from "../utils/createNotification.js";

const populateLabRequest = (query) =>
  query
    .populate("patient", "hospitalId name mobile gender bloodGroup")
    .populate("doctor", "hospitalId name")
    .populate("collectedBy", "hospitalId name")
    .populate("processedBy", "hospitalId name")
    .populate(
      "appointment",
      "appointmentNo appointmentDate appointmentTime reason"
    );

const generateRequestNo = () => `LAB-${Date.now()}`;

// Doctor creates a laboratory request
export const createLabRequest = async (req, res) => {
  try {
    const {
      appointmentId,
      tests,
      priority,
      clinicalIndication
    } = req.body;

    // Validate request input
    if (
      !mongoose.isValidObjectId(appointmentId) ||
      !Array.isArray(tests) ||
      tests.length === 0
    ) {
      return res.status(400).json({
        message: "Valid appointment and at least one test are required"
      });
    }

    // Fetch the exact appointment selected by the doctor.
    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: req.user._id,
      status: { $in: ["in_consultation", "completed"] }
    });

    if (!appointment) {
      return res.status(404).json({
        message: "Eligible appointment not found for this doctor"
      });
    }

    // Validate patient
    const patient = await User.findOne({
      _id: appointment.patient,
      role: "patient",
      isActive: true
    });

    if (!patient) {
      return res.status(404).json({
        message: "Patient not found or inactive"
      });
    }

    // Normalize test names
    const normalizedTests = tests.map((test) =>
      typeof test === "string" ? test.trim() : ""
    );

    if (normalizedTests.some((test) => !test)) {
      return res.status(400).json({
        message: "Invalid laboratory test selection"
      });
    }

    const uniqueTests = [...new Set(normalizedTests)];

    // Fetch active catalog tests and prices
    const catalogTests = await LabTest.find({
      testName: { $in: uniqueTests },
      isActive: true
    }).select("testName price");

    const catalogMap = new Map(
      catalogTests.map((test) => [test.testName, test])
    );

    const unavailableTests = uniqueTests.filter(
      (name) => !catalogMap.has(name)
    );

    if (unavailableTests.length > 0) {
      return res.status(400).json({
        message: "Some selected laboratory tests are unavailable",
        unavailableTests
      });
    }

    // Snapshot server-side prices
    const pricedTests = uniqueTests.map((name) => {
      const catalogTest = catalogMap.get(name);
      const price = Number(catalogTest.price);

      if (!Number.isFinite(price) || price < 0) {
        throw new Error(`Invalid catalog price for ${name}`);
      }

      return {
        testName: catalogTest.testName,
        unitPrice: Math.round(price * 100) / 100
      };
    });

    // Create request using the exact appointment document fetched above.
    const request = await LabRequest.create({
      requestNo: generateRequestNo(),
      appointment: appointment._id,
      patient: appointment.patient,
      doctor: appointment.doctor,
      tests: pricedTests,
      priority: priority === "urgent" ? "urgent" : "normal",
      clinicalIndication: String(clinicalIndication || "").trim()
    });

    // Diagnostic log to verify appointment and billing linkage.
    console.log("LAB REQUEST CREATED:", {
      requestNo: request.requestNo,
      appointmentNo: appointment.appointmentNo,
      savedAppointmentId: String(request.appointment),
      expectedAppointmentId: String(appointment._id),
      patientId: String(request.patient),
      tests: request.tests.map((test) => ({
        testName: test.testName,
        unitPrice: test.unitPrice
      }))
    });

    // Notify active laboratory staff
    const labStaff = await User.find({
      role: "lab_staff",
      isActive: true
    }).select("_id");

    await Promise.all(
      labStaff.map((staff) =>
        createNotification({
          recipient: staff._id,
          title: "New Laboratory Request",
          message: `New laboratory request ${request.requestNo} has been created for ${patient.name}.`,
          type: "laboratory",
          sourceModel: "LabRequest",
          sourceId: request._id,
          eventKey: `lab-request-created-staff-${request._id}-${staff._id}`
        })
      )
    );

    // Notify patient
    await createNotification({
      recipient: request.patient,
      title: "Laboratory Request Created",
      message: `Your doctor has requested laboratory tests. Request number: ${request.requestNo}.`,
      type: "laboratory",
      sourceModel: "LabRequest",
      sourceId: request._id,
      eventKey: `lab-request-created-patient-${request._id}`
    });

    const populated = await populateLabRequest(
      LabRequest.findById(request._id)
    );

    return res.status(201).json({
      message: "Laboratory request created successfully",
      request: populated
    });

  } catch (error) {
    console.error("Create lab request:", error);

    return res.status(500).json({
      message: error.message || "Unable to create laboratory request"
    });
  }
};

// Doctor views only their own requests
export const getDoctorLabRequests = async (req, res) => {
  try {
    const requests = await populateLabRequest(
      LabRequest.find({
        doctor: req.user._id
      }).sort({ createdAt: -1 })
    );

    return res.json({ requests });

  } catch (error) {
    console.error("Doctor lab requests:", error);

    return res.status(500).json({
      message: "Unable to load laboratory requests"
    });
  }
};

// Lab staff views laboratory requests
export const getLabRequests = async (req, res) => {
  try {
    const filter = {};

    if (req.query.status && req.query.status !== "all") {
      filter.status = req.query.status;
    }

    if (req.query.search) {
      const search = String(req.query.search).trim();

      const regex = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

      const matchingPatients = await User.find({
        role: "patient",
        $or: [
          { name: regex },
          { hospitalId: regex },
          { mobile: regex }
        ]
      }).select("_id");

      filter.$or = [
        { requestNo: regex },
        {
          patient: {
            $in: matchingPatients.map((p) => p._id)
          }
        }
      ];
    }

    const requests = await populateLabRequest(
      LabRequest.find(filter).sort({ createdAt: -1 })
    );

    return res.json({ requests });

  } catch (error) {
    console.error("Get lab requests:", error);

    return res.status(500).json({
      message: "Unable to load laboratory requests"
    });
  }
};

// Lab staff updates sample and processing status
export const updateLabStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const transitions = {
      requested: "sample_collected",
      sample_collected: "processing"
    };

    const request = await LabRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        message: "Laboratory request not found"
      });
    }

    if (transitions[request.status] !== status) {
      return res.status(400).json({
        message: `Cannot change status from ${request.status} to ${status}`
      });
    }

    request.status = status;

    if (status === "sample_collected") {
      request.collectedAt = new Date();
      request.collectedBy = req.user._id;
    }

    if (status === "processing") {
      request.processedBy = req.user._id;
    }

    await request.save();

    // Notify doctor and patient about the status change
    const statusMessages = {
      sample_collected: "The sample has been collected.",
      processing: "Laboratory processing has started."
    };

    const recipients = [
      {
        id: request.doctor,
        role: "doctor"
      },
      {
        id: request.patient,
        role: "patient"
      }
    ];

    await Promise.all(
      recipients.map((recipient) =>
        createNotification({
          recipient: recipient.id,
          title: "Laboratory Status Updated",
          message: `${request.requestNo}: ${statusMessages[status]}`,
          type: "laboratory",
          sourceModel: "LabRequest",
          sourceId: request._id,
          eventKey: `lab-status-${request._id}-${status}-${recipient.role}`
        })
      )
    );

    const populated = await populateLabRequest(
      LabRequest.findById(request._id)
    );

    return res.json({
      message: "Laboratory status updated successfully",
      request: populated
    });

  } catch (error) {
    console.error("Update lab status:", error);

    return res.status(500).json({
      message: "Unable to update laboratory status"
    });
  }
};

// Lab staff enters results and completes the report
export const completeLabReport = async (req, res) => {
  try {
    const { results } = req.body;

    if (!Array.isArray(results) || results.length === 0) {
      return res.status(400).json({
        message: "Laboratory results are required"
      });
    }

    const request = await LabRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        message: "Laboratory request not found"
      });
    }

    if (request.status !== "processing") {
      return res.status(400).json({
        message: "Request must be in processing status before report completion"
      });
    }

    const submitted = new Map(
      results.map((item) => [String(item.testId), item])
    );

    if (submitted.size !== request.tests.length) {
      return res.status(400).json({
        message: "Submitted results do not match the requested tests"
      });
    }

    for (const test of request.tests) {
      const result = submitted.get(String(test._id));

      if (!result || !String(result.result || "").trim()) {
        return res.status(400).json({
          message: `Result required for ${test.testName}`
        });
      }

      // Preserve testName and unitPrice.
      test.result = String(result.result).trim();
      test.unit = String(result.unit || "").trim();
      test.referenceRange = String(
        result.referenceRange || ""
      ).trim();
      test.remarks = String(result.remarks || "").trim();
    }

    request.status = "completed";
    request.completedAt = new Date();
    request.processedBy = req.user._id;

    await request.save();

    console.log("LAB REPORT COMPLETED:", {
      requestNo: request.requestNo,
      appointmentId: String(request.appointment),
      tests: request.tests.map((test) => ({
        testName: test.testName,
        unitPrice: test.unitPrice
      }))
    });

    // Notify doctor
    await createNotification({
      recipient: request.doctor,
      title: "Laboratory Report Ready",
      message: `Laboratory report ${request.requestNo} has been completed and is ready for review.`,
      type: "laboratory",
      sourceModel: "LabRequest",
      sourceId: request._id,
      eventKey: `lab-report-completed-doctor-${request._id}`
    });

    // Notify patient
    await createNotification({
      recipient: request.patient,
      title: "Laboratory Report Completed",
      message: `Your laboratory report ${request.requestNo} is now available.`,
      type: "laboratory",
      sourceModel: "LabRequest",
      sourceId: request._id,
      eventKey: `lab-report-completed-patient-${request._id}`
    });

    const populated = await populateLabRequest(
      LabRequest.findById(request._id)
    );

    return res.json({
      message: "Laboratory report completed successfully",
      request: populated
    });

  } catch (error) {
    console.error("Complete lab report:", error);

    return res.status(500).json({
      message: "Unable to complete laboratory report"
    });
  }
};

// Doctor views completed reports belonging to their own requests
export const getDoctorLabReports = async (req, res) => {
  try {
    const requests = await populateLabRequest(
      LabRequest.find({
        doctor: req.user._id,
        status: "completed"
      }).sort({ completedAt: -1 })
    );

    return res.json({ reports: requests });

  } catch (error) {
    console.error("Doctor lab reports:", error);

    return res.status(500).json({
      message: "Unable to load laboratory reports"
    });
  }
};

// Lab staff views completed reports
export const getLabReports = async (req, res) => {
  try {
    const reports = await populateLabRequest(
      LabRequest.find({
        status: "completed"
      }).sort({ completedAt: -1 })
    );

    return res.json({ reports });

  } catch (error) {
    console.error("Lab reports:", error);

    return res.status(500).json({
      message: "Unable to load laboratory reports"
    });
  }
};
