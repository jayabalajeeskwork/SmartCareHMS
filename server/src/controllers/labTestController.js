
import mongoose from "mongoose";
import LabTest from "../models/LabTest.js";

const validPrice = (price) =>
  price !== undefined &&
  price !== null &&
  price !== "" &&
  Number.isFinite(Number(price)) &&
  Number(price) >= 0;

export const getLabTests = async (req, res) => {
  try {
    const { search = "", status = "all" } = req.query;

    const filter = {};

    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;

    if (search.trim()) {
      filter.testName = {
        $regex: search.trim(),
        $options: "i"
      };
    }

    const tests = await LabTest.find(filter)
      .populate("createdBy", "name hospitalId")
      .sort({ testName: 1 });

    return res.status(200).json({
      message: "Laboratory tests fetched successfully",
      count: tests.length,
      tests
    });
  } catch (error) {
    console.error("Get lab tests error:", error);
    return res.status(500).json({
      message: "Failed to fetch laboratory tests"
    });
  }
};

export const createLabTest = async (req, res) => {
  try {
    const { testName, description = "", price } = req.body;

    if (!testName?.trim()) {
      return res.status(400).json({
        message: "Test name is required"
      });
    }

    if (!validPrice(price)) {
      return res.status(400).json({
        message: "Enter a valid test price"
      });
    }

    const normalizedName = testName.trim();

    const existing = await LabTest.findOne({
      testName: {
        $regex: `^${normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        $options: "i"
      }
    });

    if (existing) {
      return res.status(409).json({
        message: "This laboratory test already exists"
      });
    }

    const test = await LabTest.create({
      testName: normalizedName,
      description: description.trim(),
      price: Math.round(Number(price) * 100) / 100,
      createdBy: req.user._id
    });

    return res.status(201).json({
      message: "Laboratory test created successfully",
      test
    });
  } catch (error) {
    console.error("Create lab test error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This laboratory test already exists"
      });
    }

    return res.status(500).json({
      message: "Failed to create laboratory test"
    });
  }
};

export const updateLabTest = async (req, res) => {
  try {
    const { id } = req.params;
    const { testName, description, price } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid laboratory test ID"
      });
    }

    const test = await LabTest.findById(id);

    if (!test) {
      return res.status(404).json({
        message: "Laboratory test not found"
      });
    }

    if (testName !== undefined) {
      if (!testName.trim()) {
        return res.status(400).json({
          message: "Test name cannot be empty"
        });
      }

      const duplicate = await LabTest.findOne({
        _id: { $ne: id },
        testName: {
          $regex: `^${testName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          $options: "i"
        }
      });

      if (duplicate) {
        return res.status(409).json({
          message: "Another laboratory test already uses this name"
        });
      }

      test.testName = testName.trim();
    }

    if (description !== undefined) {
      test.description = description.trim();
    }

    if (price !== undefined) {
      if (!validPrice(price)) {
        return res.status(400).json({
          message: "Enter a valid test price"
        });
      }

      test.price = Math.round(Number(price) * 100) / 100;
    }

    await test.save();

    return res.status(200).json({
      message: "Laboratory test updated successfully",
      test
    });
  } catch (error) {
    console.error("Update lab test error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This laboratory test name already exists"
      });
    }

    return res.status(500).json({
      message: "Failed to update laboratory test"
    });
  }
};

export const updateLabTestStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid laboratory test ID"
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive must be true or false"
      });
    }

    const test = await LabTest.findByIdAndUpdate(
      id,
      { $set: { isActive } },
      { new: true, runValidators: true }
    );

    if (!test) {
      return res.status(404).json({
        message: "Laboratory test not found"
      });
    }

    return res.status(200).json({
      message: `Laboratory test ${isActive ? "activated" : "deactivated"} successfully`,
      test
    });
  } catch (error) {
    console.error("Update lab test status error:", error);
    return res.status(500).json({
      message: "Failed to update laboratory test status"
    });
  }
};
