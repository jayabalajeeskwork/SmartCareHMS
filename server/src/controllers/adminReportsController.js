
import Appointment from "../models/Appointment.js";
import BillingInvoice from "../models/BillingInvoice.js";
import LabRequest from "../models/LabRequest.js";
import Prescription from "../models/Prescription.js";
import User from "../models/User.js";

const getDateRange = (query) => {
  const { from, to } = query;

  const startDate = from ? new Date(`${from}T00:00:00.000Z`) : null;
  const endDate = to ? new Date(`${to}T23:59:59.999Z`) : null;

  if (
    (startDate && Number.isNaN(startDate.getTime())) ||
    (endDate && Number.isNaN(endDate.getTime()))
  ) {
    throw new Error("Invalid date filter.");
  }

  if (startDate && endDate && startDate > endDate) {
    throw new Error("From date cannot be after to date.");
  }

  return { startDate, endDate };
};

const dateMatch = (field, startDate, endDate) => {
  const match = {};

  if (startDate || endDate) {
    match[field] = {};

    if (startDate) match[field].$gte = startDate;
    if (endDate) match[field].$lte = endDate;
  }

  return match;
};

export const getAdminReports = async (req, res) => {
  try {
    const { startDate, endDate } = getDateRange(req.query);

    const appointmentMatch = dateMatch(
      "appointmentDate",
      startDate,
      endDate
    );

    const invoiceMatch = {
      ...dateMatch("createdAt", startDate, endDate),
      status: { $in: ["issued", "partially_paid", "paid"] }
    };

    const labMatch = dateMatch("createdAt", startDate, endDate);
    const prescriptionMatch = dateMatch(
      "createdAt",
      startDate,
      endDate
    );

    const paymentDateMatch = dateMatch(
      "payments.paidAt",
      startDate,
      endDate
    );

    const dispensingDateMatch = dateMatch(
      "items.dispensingRecords.dispensedAt",
      startDate,
      endDate
    );

    const [
      appointmentStats,
      doctorStats,
      invoiceStats,
      paymentStats,
      labStats,
      prescriptionStats,
      dispensingStats,
      patientRegistrations
    ] = await Promise.all([
      Appointment.aggregate([
        { $match: appointmentMatch },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ]),

      Appointment.aggregate([
        { $match: appointmentMatch },
        {
          $group: {
            _id: "$doctor",
            totalAppointments: { $sum: 1 },
            completedAppointments: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, 1, 0]
              }
            },
            cancelledAppointments: {
              $sum: {
                $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0]
              }
            }
          }
        },
        { $sort: { totalAppointments: -1 } }
      ]),

      BillingInvoice.aggregate([
        { $match: invoiceMatch },
        {
          $group: {
            _id: null,
            invoiceCount: { $sum: 1 },
            totalBilled: { $sum: "$grandTotal" },
            totalOutstanding: { $sum: "$balanceDue" }
          }
        }
      ]),

      BillingInvoice.aggregate([
        { $unwind: "$payments" },
        { $match: paymentDateMatch },
        {
          $group: {
            _id: null,
            totalCollected: { $sum: "$payments.amount" },
            paymentCount: { $sum: 1 }
          }
        }
      ]),

      LabRequest.aggregate([
        { $match: labMatch },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ]),

      Prescription.aggregate([
        { $match: prescriptionMatch },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ]),

      Prescription.aggregate([
        { $unwind: "$items" },
        { $unwind: "$items.dispensingRecords" },
        { $match: dispensingDateMatch },
        {
          $group: {
            _id: null,
            dispensingCount: { $sum: 1 },
            totalQuantityDispensed: {
              $sum: "$items.dispensingRecords.quantity"
            },
            dispensingValue: {
              $sum: {
                $multiply: [
                  "$items.dispensingRecords.quantity",
                  "$items.dispensingRecords.unitPrice"
                ]
              }
            }
          }
        }
      ]),

      User.countDocuments({
        role: "patient",
        ...dateMatch("createdAt", startDate, endDate)
      })
    ]);

    const doctorIds = doctorStats.map((item) => item._id);

    const doctors = await User.find({
      _id: { $in: doctorIds }
    }).select("name");

    const doctorNameMap = new Map(
      doctors.map((doctor) => [
        doctor._id.toString(),
        doctor.name
      ])
    );

    const appointmentCounts = {
      scheduled: 0,
      checked_in: 0,
      in_consultation: 0,
      completed: 0,
      cancelled: 0,
      no_show: 0
    };

    appointmentStats.forEach((item) => {
      appointmentCounts[item._id] = item.count;
    });

    const labCounts = {
      requested: 0,
      sample_collected: 0,
      processing: 0,
      completed: 0,
      cancelled: 0
    };

    labStats.forEach((item) => {
      labCounts[item._id] = item.count;
    });

    const prescriptionCounts = {
      pending: 0,
      partially_dispensed: 0,
      dispensing: 0,
      dispensed: 0,
      cancelled: 0
    };

    prescriptionStats.forEach((item) => {
      prescriptionCounts[item._id] = item.count;
    });

    const invoice = invoiceStats[0] || {};
    const payments = paymentStats[0] || {};
    const dispensing = dispensingStats[0] || {};

    const totalAppointments = Object.values(
      appointmentCounts
    ).reduce((total, count) => total + count, 0);

    const totalLabRequests = Object.values(
      labCounts
    ).reduce((total, count) => total + count, 0);

    const totalPrescriptions = Object.values(
      prescriptionCounts
    ).reduce((total, count) => total + count, 0);

    res.status(200).json({
      success: true,
      filters: {
        from: startDate,
        to: endDate
      },
      data: {
        appointments: {
          total: totalAppointments,
          byStatus: appointmentCounts
        },

        revenue: {
          invoiceCount: invoice.invoiceCount || 0,
          totalBilled: invoice.totalBilled || 0,
          totalCollected: payments.totalCollected || 0,
          totalOutstanding: invoice.totalOutstanding || 0,
          paymentCount: payments.paymentCount || 0
        },

        doctors: doctorStats.map((item) => ({
          doctorId: item._id,
          doctorName:
            doctorNameMap.get(item._id.toString()) || "Unknown Doctor",
          totalAppointments: item.totalAppointments,
          completedAppointments: item.completedAppointments,
          cancelledAppointments: item.cancelledAppointments
        })),

        laboratory: {
          total: totalLabRequests,
          byStatus: labCounts
        },

        pharmacy: {
          totalPrescriptions,
          byStatus: prescriptionCounts,
          dispensingCount: dispensing.dispensingCount || 0,
          totalQuantityDispensed:
            dispensing.totalQuantityDispensed || 0,
          dispensingValue: dispensing.dispensingValue || 0
        },

        patients: {
          newRegistrations: patientRegistrations
        }
      }
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "Unable to generate admin reports."
    });
  }
};
