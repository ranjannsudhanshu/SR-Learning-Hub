const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, trim: true },
    pass: { type: String, required: true },
    mob: { type: Number, required: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ["admin", "superadmin"], default: "admin" }
}, { timestamps: true });

module.exports = mongoose.models.admin || mongoose.model("admin", adminSchema);
