const mongoose = require("mongoose");

const videoSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  link: { type: String, default: "", trim: true },
  section: { type: String, required: true, default: "General", trim: true, maxlength: 80 },
  contentType: { type: String, enum: ["video", "text", "mixed", "document", "video-pdf"], default: "video" },
  content: { type: String, default: "" },
  pdfUrl: { type: String, default: "", trim: true },
  pdfName: { type: String, default: "", trim: true },
  Dis: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
  index: { type: Number, required: true }
});

const Video = mongoose.model("Video", videoSchema);
module.exports = Video;
