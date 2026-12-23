
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import generateHospitalId from "../utils/generateHospitalId.js";

const staffRoles = [
  "doctor",
  "receptionist",
  "lab_staff",
  "pharmacist"
];

const formatUser = (user) => ({
  id: user._id,
  hospitalId: user.hospitalId,
  name: user.name,
  mobile: user.mobile,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt
});

// GET: View all hospital users
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: "success",
      count: users.length,
      data: users.map(formatUser)
    });
  } catch (error) {
    console.error("Get users error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Unable to fetch users"
    });
  }
};

// POST: Create staff account
export const createStaffUser = async (req, res) => {
  try {
    const { name, mobile, password, role } = req.body;

    if (!name?.trim() || !mobile?.trim() || !password || !role) {
      return res.status(400).json({
        status: "error",
        message: "Name, mobile, password and role are required"
      });
    }

    if (!staffRoles.includes(role)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid staff role"
      });
    }

    const existingUser = await User.findOne({ mobile: mobile.trim() });

    if (existingUser) {
      return res.status(409).json({
        status: "error",
        message: "This mobile number is already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const hospitalId = await generateHospitalId(role);

    const user = await User.create({
      hospitalId,
      name: name.trim(),
      mobile: mobile.trim(),
      password: hashedPassword,
      role
    });

    res.status(201).json({
      status: "success",
      message: "Staff account created successfully",
      data: formatUser(user)
    });
  } catch (error) {
    console.error("Create staff error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        status: "error",
        message: "Mobile number or hospital ID already exists"
      });
    }

    res.status(500).json({
      status: "error",
      message: "Unable to create staff account"
    });
  }
};

// PATCH: Activate or deactivate staff account
export const updateStaffStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        status: "error",
        message: "A valid account status is required"
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        status: "error",
        message: "User not found"
      });
    }

    // Admin cannot deactivate themselves or patient accounts here.
    if (user.role === "admin" || user.role === "patient") {
      return res.status(403).json({
        status: "error",
        message: "This account cannot be changed from staff management"
      });
    }

    user.isActive = isActive;
    await user.save();

    res.status(200).json({
      status: "success",
      message: isActive
        ? "Staff account activated"
        : "Staff account deactivated",
      data: formatUser(user)
    });
  } catch (error) {
    console.error("Update staff status error:", error.message);

    res.status(500).json({
      status: "error",
      message: "Unable to update staff account"
    });
  }
};
