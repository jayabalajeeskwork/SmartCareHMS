import User from "../models/User.js";

const formatPatient = (patient) => ({
  id: patient._id,
  hospitalId: patient.hospitalId,
  name: patient.name,
  mobile: patient.mobile,
  gender: patient.gender,
  dateOfBirth: patient.dateOfBirth,
  address: patient.address,
  bloodGroup: patient.bloodGroup,
  emergencyContact: patient.emergencyContact,
  isActive: patient.isActive,
  createdAt: patient.createdAt
});

// GET /api/admin/patients
export const getPatients = async (req, res) => {
  try {
    const { search = "" } = req.query;

    const filter = { role: "patient" };

    if (search.trim()) {
      const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { name: { $regex: safeSearch, $options: "i" } },
        { mobile: { $regex: safeSearch } },
        { hospitalId: { $regex: safeSearch, $options: "i" } }
      ];
    }

    const patients = await User.find(filter)
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: "success",
      count: patients.length,
      data: patients.map(formatPatient)
    });
  } catch (error) {
    console.error("Get patients error:", error.message);
    res.status(500).json({
      status: "error",
      message: "Unable to fetch patients"
    });
  }
};

// PATCH /api/admin/patients/:id
export const updatePatient = async (req, res) => {
  try {
    const {
      name,
      mobile,
      gender,
      dateOfBirth,
      address,
      bloodGroup,
      emergencyContact
    } = req.body;

    const patient = await User.findOne({
      _id: req.params.id,
      role: "patient"
    });

    if (!patient) {
      return res.status(404).json({
        status: "error",
        message: "Patient not found"
      });
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          status: "error",
          message: "Patient name is required"
        });
      }
      patient.name = name.trim();
    }

    if (mobile !== undefined) {
      const cleanMobile = String(mobile).trim();

      if (!/^[0-9]{10}$/.test(cleanMobile)) {
        return res.status(400).json({
          status: "error",
          message: "Mobile number must contain exactly 10 digits"
        });
      }

      const duplicate = await User.findOne({
        mobile: cleanMobile,
        _id: { $ne: patient._id }
      });

      if (duplicate) {
        return res.status(409).json({
          status: "error",
          message: "This mobile number is already registered"
        });
      }

      patient.mobile = cleanMobile;
    }

    if (gender !== undefined) patient.gender = gender;
    if (dateOfBirth !== undefined) {
      patient.dateOfBirth = dateOfBirth || null;
    }
    if (address !== undefined) patient.address = address;
    if (bloodGroup !== undefined) patient.bloodGroup = bloodGroup;
    if (emergencyContact !== undefined) {
      const contact = String(emergencyContact).trim();

      if (contact && !/^[0-9]{10}$/.test(contact)) {
        return res.status(400).json({
          status: "error",
          message: "Emergency contact must contain exactly 10 digits"
        });
      }

      patient.emergencyContact = contact;
    }

    await patient.save();

    res.status(200).json({
      status: "success",
      message: "Patient details updated successfully",
      data: formatPatient(patient)
    });
  } catch (error) {
    console.error("Update patient error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        status: "error",
        message: "Mobile number is already registered"
      });
    }

    res.status(500).json({
      status: "error",
      message: "Unable to update patient"
    });
  }
};