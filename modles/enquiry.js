const mongoose = require("mongoose");
const enquirySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
  username: { type: String, trim: true, default: "" },
  topic: { type: String, required: true, trim: true, maxlength: 120 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  status: { type: String, enum: ["New", "In Progress", "Resolved"], default: "New" },
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model("Enquiry", enquirySchema);
