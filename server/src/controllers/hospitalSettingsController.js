import HospitalSettings from "../models/HospitalSettings.js";

const DEFAULT_SETTINGS = {
  settingsKey: "MAIN"
};

const allowedFields = [
  "hospitalName",
  "registrationNumber",
  "phone",
  "email",
  "website",
  "logoUrl",
  "address",
  "city",
  "state",
  "postalCode",
  "country",
  "openingTime",
  "closingTime",
  "workingDays",
  "currency",
  "timezone",
  "appointmentSlotMinutes"
];

export const getHospitalSettings = async (req, res) => {
  try {
    let settings = await HospitalSettings.findOne(DEFAULT_SETTINGS);

    if (!settings) {
      settings = await HospitalSettings.create(DEFAULT_SETTINGS);
    }

    return res.status(200).json({
      success: true,
      data: settings
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch hospital settings",
      error: error.message
    });
  }
};

export const updateHospitalSettings = async (req, res) => {
  try {
    const updateData = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    if (
      updateData.phone !== undefined &&
      updateData.phone !== "" &&
      !/^\d{10}$/.test(updateData.phone)
    ) {
      return res.status(400).json({
        success: false,
        message: "Hospital mobile number must contain exactly 10 digits"
      });
    }

    if (
      updateData.appointmentSlotMinutes !== undefined &&
      (!Number.isInteger(Number(updateData.appointmentSlotMinutes)) ||
        Number(updateData.appointmentSlotMinutes) < 5)
    ) {
      return res.status(400).json({
        success: false,
        message: "Appointment slot must be at least 5 minutes"
      });
    }

    if (updateData.appointmentSlotMinutes !== undefined) {
      updateData.appointmentSlotMinutes = Number(
        updateData.appointmentSlotMinutes
      );
    }

    const settings = await HospitalSettings.findOneAndUpdate(
      DEFAULT_SETTINGS,
      {
        $set: updateData,
        $setOnInsert: DEFAULT_SETTINGS
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return res.status(200).json({
      success: true,
      message: "Hospital settings updated successfully",
      data: settings
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to update hospital settings",
      error: error.message
    });
  }
};