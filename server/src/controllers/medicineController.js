
import Medicine from "../models/Medicine.js";

const formatMedicine = (medicine) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(medicine.expiryDate);
  expiry.setHours(0, 0, 0, 0);

  return {
    ...medicine.toObject(),
    stockStatus:
      medicine.quantity === 0
        ? "out_of_stock"
        : medicine.quantity <= medicine.reorderLevel
        ? "low_stock"
        : "in_stock",
    expiryStatus:
      expiry < today ? "expired" : "valid"
  };
};

// GET all medicines
export const getMedicines = async (req, res) => {
  try {
    const { search = "", status = "all" } = req.query;

    const filter = {};

    if (search.trim()) {
      const searchRegex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

      filter.$or = [
        { medicineName: searchRegex },
        { genericName: searchRegex },
        { category: searchRegex },
        { batchNumber: searchRegex },
        { manufacturer: searchRegex }
      ];
    }

    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;

    const medicines = await Medicine.find(filter)
      .sort({ medicineName: 1, expiryDate: 1 });

    res.json({
      success: true,
      medicines: medicines.map(formatMedicine)
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch medicines",
      error: error.message
    });
  }
};

// CREATE medicine batch
export const createMedicine = async (req, res) => {
  try {
    const {
      medicineName,
      genericName,
      category,
      strength,
      dosageForm,
      manufacturer,
      batchNumber,
      expiryDate,
      quantity,
      unitPrice,
      reorderLevel
    } = req.body;

    if (
      !medicineName ||
      !category ||
      !strength ||
      !dosageForm ||
      !batchNumber ||
      !expiryDate ||
      quantity === undefined ||
      unitPrice === undefined
    ) {
      return res.status(400).json({
        message: "Please fill all required medicine fields"
      });
    }

    const expiry = new Date(expiryDate);

    if (Number.isNaN(expiry.getTime())) {
      return res.status(400).json({
        message: "Invalid expiry date"
      });
    }

    if (expiry < new Date()) {
      return res.status(400).json({
        message: "Expiry date must be in the future"
      });
    }

    if (
      !Number.isFinite(Number(quantity)) ||
      Number(quantity) < 0 ||
      !Number.isFinite(Number(unitPrice)) ||
      Number(unitPrice) < 0 ||
      !Number.isFinite(Number(reorderLevel ?? 10)) ||
      Number(reorderLevel ?? 10) < 0
    ) {
      return res.status(400).json({
        message: "Quantity, price and reorder level must be valid non-negative numbers"
      });
    }

    const existing = await Medicine.findOne({
      medicineName: medicineName.trim(),
      strength: strength.trim(),
      batchNumber: batchNumber.trim()
    });

    if (existing) {
      return res.status(409).json({
        message: "This medicine batch already exists"
      });
    }

    const medicine = await Medicine.create({
      medicineName,
      genericName,
      category,
      strength,
      dosageForm,
      manufacturer,
      batchNumber,
      expiryDate: expiry,
      quantity: Number(quantity),
      unitPrice: Number(unitPrice),
      reorderLevel: Number(reorderLevel ?? 10),
      createdBy: req.user._id
    });

    res.status(201).json({
      success: true,
      message: "Medicine added successfully",
      medicine: formatMedicine(medicine)
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to add medicine",
      error: error.message
    });
  }
};

// UPDATE medicine details
export const updateMedicine = async (req, res) => {
  try {
    const {
      medicineName,
      genericName,
      category,
      strength,
      dosageForm,
      manufacturer,
      batchNumber,
      expiryDate,
      unitPrice,
      reorderLevel
    } = req.body;

    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      return res.status(404).json({
        message: "Medicine not found"
      });
    }

    if (medicineName !== undefined) medicine.medicineName = medicineName.trim();
    if (genericName !== undefined) medicine.genericName = genericName.trim();
    if (category !== undefined) medicine.category = category.trim();
    if (strength !== undefined) medicine.strength = strength.trim();
    if (dosageForm !== undefined) medicine.dosageForm = dosageForm;
    if (manufacturer !== undefined) medicine.manufacturer = manufacturer.trim();
    if (batchNumber !== undefined) medicine.batchNumber = batchNumber.trim();

    if (expiryDate !== undefined) {
      const expiry = new Date(expiryDate);

      if (Number.isNaN(expiry.getTime()) || expiry < new Date()) {
        return res.status(400).json({
          message: "Please provide a valid future expiry date"
        });
      }

      medicine.expiryDate = expiry;
    }

    if (unitPrice !== undefined) {
      if (!Number.isFinite(Number(unitPrice)) || Number(unitPrice) < 0) {
        return res.status(400).json({
          message: "Invalid unit price"
        });
      }

      medicine.unitPrice = Number(unitPrice);
    }

    if (reorderLevel !== undefined) {
      if (!Number.isFinite(Number(reorderLevel)) || Number(reorderLevel) < 0) {
        return res.status(400).json({
          message: "Invalid reorder level"
        });
      }

      medicine.reorderLevel = Number(reorderLevel);
    }

    await medicine.save();

    res.json({
      success: true,
      message: "Medicine updated successfully",
      medicine: formatMedicine(medicine)
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update medicine",
      error: error.message
    });
  }
};

// UPDATE stock quantity
export const updateMedicineStock = async (req, res) => {
  try {
    const { quantity, operation } = req.body;

    if (
      !Number.isInteger(Number(quantity)) ||
      Number(quantity) <= 0 ||
      !["add", "remove"].includes(operation)
    ) {
      return res.status(400).json({
        message: "Enter a valid positive quantity and stock operation"
      });
    }

    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
      return res.status(404).json({
        message: "Medicine not found"
      });
    }

    if (operation === "remove" && medicine.quantity < Number(quantity)) {
      return res.status(400).json({
        message: "Insufficient stock"
      });
    }

    medicine.quantity +=
      operation === "add" ? Number(quantity) : -Number(quantity);

    await medicine.save();

    res.json({
      success: true,
      message: "Medicine stock updated successfully",
      medicine: formatMedicine(medicine)
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update medicine stock",
      error: error.message
    });
  }
};

// ACTIVATE / DEACTIVATE medicine
export const updateMedicineStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "Invalid medicine status"
      });
    }

    const medicine = await Medicine.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true, runValidators: true }
    );

    if (!medicine) {
      return res.status(404).json({
        message: "Medicine not found"
      });
    }

    res.json({
      success: true,
      message: "Medicine status updated successfully",
      medicine: formatMedicine(medicine)
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update medicine status",
      error: error.message
    });
  }
};
