
import Counter from "../models/Counter.js";

const prefixes = {
  admin: "ADM",
  doctor: "DOC",
  receptionist: "REC",
  lab_staff: "LAB",
  pharmacist: "PHA",
  patient: "PAT"
};

const generateHospitalId = async (role) => {
  const prefix = prefixes[role];

  if (!prefix) {
    throw new Error("Invalid user role");
  }

  const counter = await Counter.findOneAndUpdate(
    { _id: prefix },
    { $inc: { sequence: 1 } },
{ returnDocument: "after", upsert: true }
  );

  return `${prefix}-${String(counter.sequence).padStart(4, "0")}`;
};

export default generateHospitalId;
