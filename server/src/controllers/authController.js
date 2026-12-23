
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/User.js";
import generateHospitalId from "../utils/generateHospitalId.js";

// Generate JWT
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      hospitalId: user.hospitalId
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d"
    }
  );
};

// Safe user response
const userResponse = (user) => ({
  id: user._id,
  hospitalId: user.hospitalId,
  name: user.name,
  mobile: user.mobile,
  role: user.role,
  isActive: user.isActive
});

// Patient registration
export const registerPatient = async (req, res) => {
  try {
    const {
      name,
      mobile,
      password,
      gender,
      dateOfBirth,
      address,
      bloodGroup,
      emergencyContact
    } = req.body;

    if (!name || !mobile || !password) {
      return res.status(400).json({
        message: "Name, mobile and password are required"
      });
    }

    const existingUser = await User.findOne({ mobile });

    if (existingUser) {
      return res.status(409).json({
        message: "Mobile number already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const hospitalId = await generateHospitalId("patient");

    const patient = await User.create({
      hospitalId,
      name,
      mobile,
      password: hashedPassword,
      role: "patient",
      gender,
      dateOfBirth,
      address,
      bloodGroup,
      emergencyContact
    });

    const token = generateToken(patient);

    res.status(201).json({
      message: "Patient registered successfully",
      token,
      user: userResponse(patient)
    });

  } catch (error) {
    res.status(500).json({
      message: error.code === 11000
        ? "Mobile number or hospital ID already exists"
        : error.message
    });
  }
};

// Login using mobile and password
export const login = async (req, res) => {
  try {
    const { mobile, password } = req.body;

    if (!mobile || !password) {
      return res.status(400).json({
        message: "Mobile number and password are required"
      });
    }

    const user = await User.findOne({ mobile }).select("+password");

    if (!user) {
      return res.status(401).json({
        message: "Invalid mobile number or password"
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: "Your account is inactive"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid mobile number or password"
      });
    }

    const token = generateToken(user);

    res.status(200).json({
      message: "Login successful",
      token,
      user: userResponse(user)
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Logged-in user information
export const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || !user.isActive) {
      return res.status(404).json({
        message: "User not found or inactive"
      });
    }

    res.status(200).json({
      user: userResponse(user)
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};
