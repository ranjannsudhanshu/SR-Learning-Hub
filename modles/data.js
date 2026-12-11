const mongoose = require("mongoose");

const videoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  link: {
    type: String,
    required: true,
    trim: true
  },
  section: {
    type: String,
    enum: ["Programming", "Web Development", "Cybersecurity", "Networking", "AI & Machine Learning", "General"],
    default: "General",
    trim: true
  },
  Dis: {
    type: String,
    default: ""
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  index: {
    type: Number,
    required: true
  }
});

const Video = mongoose.model("Video", videoSchema);
module.exports = Video;
