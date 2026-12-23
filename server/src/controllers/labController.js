
import LabRequest from "../models/LabRequest.js";
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";

const populateLabRequest = (query) =>
  query
    .populate("patient", "hospitalId name mobile gender bloodGroup")
    .populate("doctor", "hospitalId name")
    .populate("collectedBy", "hospitalId name")
    .populate("processedBy", "hospitalId name")
    .populate("appointment", "appointmentNo appointmentDate appointmentTime reason");

const generateRequestNo = () => `LAB-${Date.now()}`;

const allowedTests = [
  "Complete Blood Count (CBC)",
  "Fasting Blood Sugar",
  "Postprandial Blood Sugar",
  "Random Blood Sugar",
  "Lipid Profile",
  "Liver Function Test",
  "Kidney Function Test",
  "Thyroid Profile",
  "Urine Routine",
  "HbA1c",
  "Electrolytes"
];

// Doctor creates a laboratory request
export const createLabRequest = async (req, res) => {
  try {
    const {
      appointmentId,
      tests,
      priority,
      clinicalIndication
    } = req.body;

    if (!appointmentId || !Array.isArray(tests) || tests.length === 0) {
      return res.status(400).json({
        message: "Appointment and at least one test are required"
      });
    }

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

    const normalizedTests = tests.map((test) =>
      typeof test === "string" ? test.trim() : ""
    );

    if (
      normalizedTests.some(
        (test) => !test || !allowedTests.includes(test)
      )
    ) {
      return res.status(400).json({
        message: "One or more selected laboratory tests are invalid"
      });
    }

    const uniqueTests = [...new Set(normalizedTests)];

    const request = await LabRequest.create({
      requestNo: generateRequestNo(),
      appointment: appointment._id,
      patient: patient._id,
      doctor: req.user._id,
      tests: uniqueTests.map((testName) => ({ testName })),
      priority: priority === "urgent" ? "urgent" : "normal",
      clinicalIndication: String(clinicalIndication || "").trim()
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
      message: "Unable to create laboratory request"
    });
  }
};

// Doctor views only their own requests
export const getDoctorLabRequests = async (req, res) => {
  try {
    const requests = await populateLabRequest(
      LabRequest.find({ doctor: req.user._id }).sort({ createdAt: -1 })
    );

    return res.json({ requests });
  } catch (error) {
    console.error("Doctor lab requests:", error);

    return res.status(500).json({
      message: "Unable to load laboratory requests"
    });
  }
};

// Lab staff views laboratory requests only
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
        { patient: { $in: matchingPatients.map((p) => p._id) } }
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

    for (const test of request.tests) {
      const result = submitted.get(String(test._id));

      if (!result || !String(result.result || "").trim()) {
        return res.status(400).json({
          message: `Result required for ${test.testName}`
        });
      }

      test.result = String(result.result).trim();
      test.unit = String(result.unit || "").trim();
      test.referenceRange = String(result.referenceRange || "").trim();
      test.remarks = String(result.remarks || "").trim();
    }

    if (submitted.size !== request.tests.length) {
      return res.status(400).json({
        message: "Submitted results do not match the requested tests"
      });
    }

    request.status = "completed";
    request.completedAt = new Date();
    request.processedBy = req.user._id;

    await request.save();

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
      LabRequest.find({ status: "completed" }).sort({ completedAt: -1 })
    );

    return res.json({ reports });
  } catch (error) {
    console.error("Lab reports:", error);

    return res.status(500).json({
      message: "Unable to load laboratory reports"
    });
  }
};
