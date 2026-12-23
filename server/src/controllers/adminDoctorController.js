
import User from "../models/User.js";
import DoctorProfile from "../models/DoctorProfile.js";

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

const formatDoctor = (doctor) => {
  const user = doctor.user;

  return {
    id: user?._id,
    hospitalId: user?.hospitalId,
    name: user?.name,
    mobile: user?.mobile,
    isActive: user?.isActive,
    specialization: doctor.specialization,
    department: doctor.department,
    qualification: doctor.qualification,
    experience: doctor.experience,
    consultationFee: doctor.consultationFee,
    availableDays: doctor.availableDays,
    startTime: doctor.startTime,
    endTime: doctor.endTime,
    bio: doctor.bio,
    profileId: doctor._id
  };
};

// Get all doctors and their profiles
export const getDoctors = async (req, res) => {
  try {
    const doctors = await User.find({
      role: "doctor"
    })
      .select("hospitalId name mobile isActive")
      .sort({ name: 1 });

    const profiles = await DoctorProfile.find({
      user: { $in: doctors.map((doctor) => doctor._id) }
    });

    const profileMap = new Map(
      profiles.map((profile) => [
        profile.user.toString(),
        profile
      ])
    );

    const result = doctors.map((doctor) => {
      const profile = profileMap.get(doctor._id.toString());

      return {
        id: doctor._id,
        hospitalId: doctor.hospitalId,
        name: doctor.name,
        mobile: doctor.mobile,
        isActive: doctor.isActive,
        profileCompleted: Boolean(profile),
        ...(profile
          ? {
              profileId: profile._id,
              specialization: profile.specialization,
              department: profile.department,
              qualification: profile.qualification,
              experience: profile.experience,
              consultationFee: profile.consultationFee,
              availableDays: profile.availableDays,
              startTime: profile.startTime,
              endTime: profile.endTime,
              bio: profile.bio
            }
          : {})
      };
    });

    return res.status(200).json({
      count: result.length,
      data: result
    });
  } catch (error) {
    console.error("Get doctors error:", error);

    return res.status(500).json({
      message: "Unable to load doctors"
    });
  }
};

// Get one doctor profile
export const getDoctorProfile = async (req, res) => {
  try {
    const doctor = await User.findOne({
      _id: req.params.id,
      role: "doctor"
    }).select("hospitalId name mobile isActive");

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor not found"
      });
    }

    const profile = await DoctorProfile.findOne({
      user: doctor._id
    });

    return res.status(200).json({
      data: {
        id: doctor._id,
        hospitalId: doctor.hospitalId,
        name: doctor.name,
        mobile: doctor.mobile,
        isActive: doctor.isActive,
        profile: profile || null
      }
    });
  } catch (error) {
    console.error("Get doctor profile error:", error);

    return res.status(500).json({
      message: "Unable to load doctor profile"
    });
  }
};

// Create or update doctor professional profile
export const saveDoctorProfile = async (req, res) => {
  try {
    const {
      specialization,
      department,
      qualification,
      experience,
      consultationFee,
      availableDays,
      startTime,
      endTime,
      bio
    } = req.body;

    const doctor = await User.findOne({
      _id: req.params.id,
      role: "doctor"
    });

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor account not found"
      });
    }

    if (
      !specialization?.trim() ||
      !department?.trim() ||
      !qualification?.trim()
    ) {
      return res.status(400).json({
        message: "Specialization, department and qualification are required"
      });
    }

    const years = Number(experience);
    const fee = Number(consultationFee);

    if (
      !Number.isFinite(years) ||
      years < 0 ||
      !Number.isFinite(fee) ||
      fee < 0
    ) {
      return res.status(400).json({
        message: "Experience and consultation fee must be valid non-negative numbers"
      });
    }

    if (
      !timePattern.test(startTime || "") ||
      !timePattern.test(endTime || "")
    ) {
      return res.status(400).json({
        message: "Please provide valid working hours"
      });
    }

    if (startTime >= endTime) {
      return res.status(400).json({
        message: "End time must be later than start time"
      });
    }

    const validDays = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday"
    ];

    if (
      !Array.isArray(availableDays) ||
      availableDays.length === 0 ||
      availableDays.some((day) => !validDays.includes(day))
    ) {
      return res.status(400).json({
        message: "Select at least one valid available day"
      });
    }

    const profile = await DoctorProfile.findOneAndUpdate(
      { user: doctor._id },
      {
        user: doctor._id,
        specialization: specialization.trim(),
        department: department.trim(),
        qualification: qualification.trim(),
        experience: years,
        consultationFee: fee,
        availableDays,
        startTime,
        endTime,
        bio: bio?.trim() || ""
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    const result = formatDoctor({
      ...profile.toObject(),
      user: doctor
    });

    return res.status(200).json({
      message: "Doctor profile saved successfully",
      data: result
    });
  } catch (error) {
    console.error("Save doctor profile error:", error);

    return res.status(500).json({
      message: "Unable to save doctor profile"
    });
  }
};
