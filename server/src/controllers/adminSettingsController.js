import HospitalSettings from "../models/HospitalSettings.js";

const getSettingsDocument = async () => {
  let settings = await HospitalSettings.findOne({
    settingsKey: "default"
  });

  if (!settings) {
    settings = await HospitalSettings.create({
      settingsKey: "default"
    });
  }

  return settings;
};

// GET /api/admin/settings
export const getHospitalSettings = async (req, res) => {
  try {
    const settings = await getSettingsDocument();

    return res.status(200).json({
      success: true,
      data: settings
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to load hospital settings.",
      error: error.message
    });
  }
};

// PUT /api/admin/settings
export const updateHospitalSettings = async (req, res) => {
  try {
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
      "openingTime",
      "closingTime",
      "workingDays",
      "currency",
      "timezone",
      "taxPercentage",
      "receiptFooter"
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid settings were provided."
      });
    }

    if (
      updates.phone !== undefined &&
      updates.phone !== "" &&
      !/^\d{10}$/.test(String(updates.phone))
    ) {
      return res.status(400).json({
        success: false,
        message: "Hospital phone number must contain exactly 10 digits."
      });
    }

    if (
      updates.taxPercentage !== undefined &&
      (
        !Number.isFinite(Number(updates.taxPercentage)) ||
        Number(updates.taxPercentage) < 0 ||
        Number(updates.taxPercentage) > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Tax percentage must be between 0 and 100."
      });
    }

    if (
      updates.workingDays !== undefined &&
      (
        !Array.isArray(updates.workingDays) ||
        updates.workingDays.some((day) =>
          ![
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday"
          ].includes(day)
        )
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid working days."
      });
    }

    const settings = await HospitalSettings.findOneAndUpdate(
      { settingsKey: "default" },
      {
        $set: updates,
        $setOnInsert: { settingsKey: "default" }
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
      message: "Hospital settings updated successfully.",
      data: settings
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to update hospital settings.",
      error: error.message
    });
  }
};