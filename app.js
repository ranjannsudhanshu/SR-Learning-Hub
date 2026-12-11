
require("dotenv").config();

const express = require("express");
const app = express();
const port = process.env.PORT || 5000;

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const data = require("./modles/data.js");
const user = require("./modles/user.js");
const admin = require("./modles/admin.js");
const idRequest = require("./modles/request.js");
const Enquiry = require("./modles/enquiry.js");

const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const multer = require("multer");
const methodOverride = require("method-override");
const session = require("express-session");
const engine = require("ejs-mate");

// ==============================
// EJS CONFIGURATION
// ==============================

app.engine("ejs", engine);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ==============================
// MIDDLEWARE
// ==============================

app.use(express.static(path.join(__dirname, "public")));

// Lesson uploads: video files up to 200 MB and PDF files up to 25 MB.
const pdfUploadDir = path.join(__dirname, "public", "uploads", "pdfs");
fs.mkdirSync(pdfUploadDir, { recursive: true });
const pdfStorage = multer.diskStorage({ destination: (_req, _file, cb) => cb(null, pdfUploadDir), filename: (_req, file, cb) => { const ext = ".pdf"; const base = path.basename(file.originalname, path.extname(file.originalname)).replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 70) || "lesson-notes"; cb(null, base + "-" + Date.now() + "-" + crypto.randomBytes(5).toString("hex") + ext); } });
const pdfUpload = multer({ storage: pdfStorage, limits: { fileSize: 25 * 1024 * 1024, files: 1 }, fileFilter: (_req, file, cb) => cb(file.mimetype === "application/pdf" && path.extname(file.originalname).toLowerCase() === ".pdf" ? null : new Error("Only PDF files are allowed."), file.mimetype === "application/pdf" && path.extname(file.originalname).toLowerCase() === ".pdf") });
const lessonUpload = multer({ storage: multer.diskStorage({ destination: (req, file, cb) => cb(null, file.fieldname === "pdfFile" ? pdfUploadDir : videoUploadDir), filename: (req, file, cb) => { const ext = path.extname(file.originalname).toLowerCase(); const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 70) || "lesson-file"; cb(null, base + "-" + Date.now() + "-" + crypto.randomBytes(5).toString("hex") + ext); } }), limits: { fileSize: 200 * 1024 * 1024, files: 2 }, fileFilter: (_req, file, cb) => { const ext = path.extname(file.originalname).toLowerCase(); const ok = file.fieldname === "videoFile" ? [".mp4", ".webm", ".ogg", ".ogv"].includes(ext) && ["video/mp4", "video/webm", "video/ogg"].includes(file.mimetype) : file.fieldname === "pdfFile" && ext === ".pdf" && file.mimetype === "application/pdf"; cb(ok ? null : new Error(file.fieldname === "videoFile" ? "Only MP4, WebM or OGG videos are allowed." : "Only PDF files are allowed."), ok); } });
const videoUploadDir = path.join(__dirname, "public", "uploads", "videos");
fs.mkdirSync(videoUploadDir, { recursive: true });
const videoStorage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, videoUploadDir),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 70) || "lesson-video";
        cb(null, base + "-" + Date.now() + "-" + crypto.randomBytes(5).toString("hex") + ext);
    }
});
const videoUpload = multer({
    storage: videoStorage,
    limits: { fileSize: 200 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
        const ok = [".mp4", ".webm", ".ogg", ".ogv"].includes(path.extname(file.originalname).toLowerCase()) &&
            ["video/mp4", "video/webm", "video/ogg"].includes(file.mimetype);
        cb(ok ? null : new Error("Only MP4, WebM or OGG video files are allowed."), ok);
    }
});
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use((req, res, next) => {
    console.log("REQUEST:", req.method, req.url);
    next();
});

app.use(methodOverride("_method"));

app.use(
    session({
        name: "srlearning.sid",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            maxAge: 1000 * 60 * 60 * 24
        }
    })
);

// ==============================
// HELPER FUNCTIONS
// ==============================

function isBcryptHash(password) {
    return /^\$2[aby]\$/.test(password || "");
}

function safeStudent(student) {
    const studentData = student.toObject
        ? student.toObject()
        : { ...student };

    delete studentData.pass;

    return studentData;
}

function isValidMobile(mob) {
    return /^\d{10}$/.test(String(mob || ""));
}

function getYouTubeVideoId(rawUrl) {
    try {
        const parsed = new URL(String(rawUrl || "").trim());
        if (!["http:", "https:"].includes(parsed.protocol)) return "";
        const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
        let videoId = "";
        if (host === "youtu.be") {
            videoId = parsed.pathname.split("/").filter(Boolean)[0] || "";
        } else if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtube-nocookie.com" || host.endsWith(".youtube-nocookie.com")) {
            videoId = parsed.searchParams.get("v") || "";
            if (!videoId) {
                const match = parsed.pathname.match(/\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})(?:[/?]|$)/);
                videoId = match ? match[1] : "";
            }
        }
        return /^[A-Za-z0-9_-]{11}$/.test(videoId) ? videoId : "";
    } catch (_) {
        return "";
    }
}

function getVideoEmbedUrl(rawUrl) {
    const youtubeId = getYouTubeVideoId(rawUrl);
    if (youtubeId) return "https://www.youtube-nocookie.com/embed/" + youtubeId + "?rel=0&playsinline=1";
    try {
        const parsed = new URL(String(rawUrl || "").trim());
        const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
        if (host === "vimeo.com" || host === "player.vimeo.com") {
            const match = parsed.pathname.match(/\/(?:video\/)?(\d+)/);
            if (match) return "https://player.vimeo.com/video/" + match[1];
        }
    } catch (_) {}
    return "";
}

function normalizeVideoLink(rawUrl) {
    const value = String(rawUrl || "").trim();
    if (!value) return "";
    const youtubeId = getYouTubeVideoId(value);
    if (youtubeId) return "https://www.youtube.com/watch?v=" + youtubeId;
    return value;
}

function getVideoMimeType(rawUrl) {
    try {
        const pathname = new URL(String(rawUrl || ""), "http://localhost").pathname.toLowerCase();
        return ({ ".mp4": "video/mp4", ".webm": "video/webm", ".ogg": "video/ogg", ".ogv": "video/ogg" })[path.extname(pathname)] || "";
    } catch (_) { return ""; }
}

// ==============================
// AUTHENTICATION MIDDLEWARE
// ==============================

function isLoggedIn(req, res, next) {
    if (req.session && req.session.isLoggedIn) {
        return next();
    }

    if (req.path.startsWith("/admin")) {
        return res.redirect("/admin");
    }

    return res.redirect("/");
}

function isAdmin(req, res, next) {
    if (req.session && req.session.isLoggedIn && req.session.role === "admin") return next();
    return res.status(403).send("Access denied: Admins only");
}

function isSuperAdmin(req, res, next) {
    if (req.session && req.session.isLoggedIn && req.session.role === "admin" && req.session.adminRole === "superadmin") return next();
    return res.status(403).send("Access denied: Super Admin only");
}

function isUser(req, res, next) {
    if (
        req.session &&
        req.session.isLoggedIn &&
        req.session.role === "user"
    ) {
        return next();
    }

    return res.status(403).send("Access denied: Users only");
}

// ==============================
// DATABASE CONNECTION
// ==============================

async function main() {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is missing in .env");
    }

    if (!process.env.SESSION_SECRET) {
        throw new Error("SESSION_SECRET is missing in .env");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected successfully");
}

// ==============================
// Retire the old password-change page URL.
app.get("/change-password", (req, res) => {
    if (req.session?.isLoggedIn && req.session.role === "admin") return res.redirect("/admin");
    return res.redirect("/");
});

// ==============================
// STUDENT ENQUIRY / DOUBT SUPPORT (PUBLIC + LOGGED-IN)
// ==============================


 // ==============================

app.get("/enquiry", (req, res) => {
    res.render("enquiry.ejs", {
        stu: req.session.user || null,
        enquirySent: req.query.sent === "1"
    });
});

// Backward-compatible student doubt URLs
app.get("/doubt", (req, res) => res.redirect("/enquiry"));
app.get("/student/doubt", (req, res) => res.redirect("/enquiry"));
app.post("/doubt", (req, res) => res.redirect(307, "/enquiry"));
app.post("/student/doubt", (req, res) => res.redirect(307, "/enquiry"));


app.post("/enquiry", async (req, res) => {
    try {
        const name = String(req.body.name || req.session.user?.name || "").trim();
        const email = String(req.body.email || req.session.user?.email || "").trim().toLowerCase();
        const topic = String(req.body.topic || "").trim();
        const message = String(req.body.message || "").trim();

        if (!name || !email || !topic || !message) {
            return res.status(400).render("enquiry.ejs", {
                stu: req.session.user || null,
                errorMsg: "Please complete all fields."
            });
        }
        if (name.length > 100 || email.length > 160 || topic.length > 120 || message.length > 5000) {
            return res.status(400).render("enquiry.ejs", {
                stu: req.session.user || null,
                errorMsg: "One or more fields are too long. Please shorten your message."
            });
        }

        await Enquiry.create({
            name, email,
            username: req.session.user?.username || "",
            topic, message
        });
        return res.redirect("/enquiry?sent=1");
    } catch (err) {
        console.error("Student enquiry error:", err);
        return res.status(500).render("enquiry.ejs", {
            stu: req.session.user || null,
            errorMsg: "Your enquiry could not be submitted. Please try again."
        });
    }
});

// ADMIN VIEW: STUDENT ENQUIRIES
app.get("/admin/enquiries", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const enquiries = await Enquiry.find().sort({ createdAt: -1 });
        res.render("adminEnquiries.ejs", { enquiries, adminUser: req.session.admin });
    } catch (err) {
        console.error("Load enquiries error:", err);
        res.status(500).send("Unable to load student enquiries.");
    }
});

// ==============================
// HOME PAGE
// ==============================

app.get("/", async (req, res) => {
    try {
        if (
            !req.session.isLoggedIn ||
            req.session.role !== "user"
        ) {
            return res.render("userlogin.ejs");
        }

        const allData = await data.find().sort({ index: 1 });
        const student = req.session.user;

        res.render("index.ejs", {
            allData,
            student,
            stu: student
        });

    } catch (err) {
        console.error("Home page error:", err);
        res.status(500).send("Unable to load home page");
    }
});

// ==============================
// STUDENT LOGIN
// ==============================

app.post("/", async (req, res) => {
    try {
        const username = req.body.username?.trim();
        const pass = req.body.pass;

        if (!username || !pass) {
            return res.status(400).send(
                "Username and password are required"
            );
        }

        const student = await user.findOne({ username });

        if (!student) {
            return res.status(401).send("Invalid credentials");
        }

        let passwordValid = false;

        if (isBcryptHash(student.pass)) {
            passwordValid = await bcrypt.compare(
                pass,
                student.pass
            );
        } else {
            // Support old plain-text student passwords
            passwordValid = pass === student.pass;

            // Upgrade old password after successful login
            if (passwordValid) {
                student.pass = await bcrypt.hash(pass, 12);
                await student.save();
            }
        }

        if (!passwordValid) {
            return res.status(401).send("Invalid credentials");
        }

        // Do not store password in session
        const studentSession = safeStudent(student);

        // Preserve Mongoose ID virtual for existing views
        studentSession.id = student.id;

        req.session.regenerate((err) => {
            if (err) {
                console.error("Student session error:", err);
                return res.status(500).send("Login session failed");
            }

            req.session.isLoggedIn = true;
            req.session.role = "user";
            req.session.user = studentSession;

            req.session.save(async (saveErr) => {
                if (saveErr) {
                    console.error("Student session save error:", saveErr);
                    return res.status(500).send("Login failed");
                }

                try {
                    const allData = await data.find().sort({ index: 1 });

                    return res.render("index.ejs", {
                        allData,
                        student: studentSession,
                        stu: studentSession
                    });

                } catch (error) {
                    console.error(error);
                    return res.status(500).send(
                        "Unable to load dashboard"
                    );
                }
            });
        });

    } catch (err) {
        console.error("Student login error:", err);
        res.status(500).send("Student login failed");
    }
});

// ==============================
// ADMIN LOGIN PAGE
// ==============================

app.get("/admin", async (req, res) => {
    try {
        if (
            !req.session.isLoggedIn ||
            req.session.role !== "admin"
        ) {
            return res.render("loginAdmin.ejs");
        }

        const adminUser = req.session.admin;

        if (!adminUser) {
            return req.session.destroy(() => {
                res.redirect("/admin");
            });
        }

        const allData = await data.find().sort({ index: 1 });
        const adm = await admin.find();
        const use = await user.find().select("-pass");

        const noData = await data.countDocuments();
        const noAdm = await admin.countDocuments();
        const nouser = await user.countDocuments();
        const reqNo = await idRequest.countDocuments();

        return res.render("admin.ejs", {
            allData,
            adminUser,
            adm,
            use,
            noData,
            noAdm,
            nouser,
            reqNo
        });

    } catch (err) {
        console.error("Admin dashboard error:", err);
        res.status(500).send("Unable to load admin dashboard");
    }
});

// ==============================
// ADMIN LOGIN
// ==============================

app.post("/admin", async (req, res) => {
    try {
        const username = req.body?.username?.trim();
        const pass = req.body?.pass;

        if (!username || !pass) {
            return res.status(400).send(
                "Username and password are required"
            );
        }

        const adminUser = await admin.findOne({ username });

        if (!adminUser) {
            return res.status(401).send("Invalid credentials");
        }

        const passwordValid = await bcrypt.compare(
            pass,
            adminUser.pass
        );

        if (!passwordValid) {
            return res.status(401).send("Invalid credentials");
        }

        req.session.regenerate((err) => {
            if (err) {
                console.error("Session regeneration error:", err);
                return res.status(500).send(
                    "Unable to create login session"
                );
            }

            req.session.isLoggedIn = true;
            req.session.role = "admin";
            req.session.adminRole = adminUser.role === "superadmin" ? "superadmin" : "admin";

            req.session.admin = {
                _id: adminUser._id,
                name: adminUser.name,
                username: adminUser.username,
                email: adminUser.email,
                mob: adminUser.mob,
                role: adminUser.role === "superadmin" ? "superadmin" : "admin"
            };

            req.session.save((saveErr) => {
                if (saveErr) {
                    console.error("Session save error:", saveErr);
                    return res.status(500).send(
                        "Unable to save login session"
                    );
                }

                return res.redirect("/admin");
            });
        });

    } catch (err) {
        console.error("Admin login error:", err);
        res.status(500).send(
            "Admin login failed. Please try again."
        );
    }
});

// ==============================
// SUPER ADMIN: ADMIN ACCOUNT MANAGEMENT
// ==============================

app.get("/super-admin/admins", isLoggedIn, isSuperAdmin, async (req, res) => {
    try {
        const admins = await admin.find().select("-pass").sort({ name: 1 });
        res.render("superAdminAdmins.ejs", { admins, adminUser: req.session.admin });
    } catch (err) {
        console.error("Super admin list error:", err);
        res.status(500).send("Unable to load admin accounts.");
    }
});

app.post("/super-admin/admins", isLoggedIn, isSuperAdmin, async (req, res) => {
    try {
        const name = String(req.body.name || "").trim();
        const username = String(req.body.username || "").trim();
        const email = String(req.body.email || "").trim().toLowerCase();
        const mob = String(req.body.mob || "").trim();
        const pass = String(req.body.pass || "");
        if (!name || !username || !email || !isValidMobile(mob) || pass.length < 8) {
            return res.status(400).send("Enter all details, a valid 10-digit mobile number and a password of at least 8 characters.");
        }
        const duplicate = await admin.findOne({ $or: [{ username }, { email }] });
        if (duplicate) return res.status(409).send("Admin username or email already exists.");
        await admin.create({ name, username, email, mob: Number(mob), pass: await bcrypt.hash(pass, 12), role: "admin" });
        res.redirect("/super-admin/admins");
    } catch (err) {
        console.error("Create admin error:", err);
        res.status(500).send("Unable to create admin account.");
    }
});

app.delete("/super-admin/admins/:id", isLoggedIn, isSuperAdmin, async (req, res) => {
    try {
        if (String(req.session.admin?._id) === String(req.params.id)) {
            return res.status(400).send("You cannot delete your own Super Admin account.");
        }
        const target = await admin.findById(req.params.id);
        if (!target) return res.status(404).send("Admin account not found.");
        if (target.role === "superadmin") return res.status(403).send("A Super Admin account cannot be deleted from this panel.");
        await admin.findByIdAndDelete(req.params.id);
        res.redirect("/super-admin/admins");
    } catch (err) {
        console.error("Delete admin error:", err);
        res.status(500).send("Unable to delete admin account.");
    }
});

// ==============================
// ADMIN CONTENT PAGE
// ==============================

app.get("/admin/content", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const allData = await data.find().sort({ index: 1 });

        res.render("content.ejs", {
            allData,
            adminUser: req.session.admin
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to load content");
    }
});

// ==============================
// ADD STUDENT PAGE
// ==============================

app.get("/admin/add-student", isLoggedIn, isAdmin, (req, res) => {
    res.render("adminAddStudent.ejs", {
        adminUser: req.session.admin
    });
});

// ==============================
// ADD STUDENT
// ==============================

app.post("/admin/add-student", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const { username, name, mob, email, pass } = req.body;
        const formData = {
            username: String(username || "").trim(),
            name: String(name || "").trim(),
            mob: String(mob || "").trim(),
            email: String(email || "").trim().toLowerCase()
        };
        const renderFormError = (message, status = 400) =>
            res.status(status).render("adminAddStudent.ejs", {
                errorMsg: message,
                formData,
                adminUser: req.session.admin
            });

        if (!formData.username || !formData.name || !formData.mob || !formData.email || !pass) {
            return renderFormError("Please complete all required fields.");
        }
        if (formData.username.length > 40 || formData.name.length > 100) {
            return renderFormError("Name or username is too long.");
        }
        if (!isValidMobile(formData.mob)) {
            return renderFormError("Enter a valid 10-digit mobile number.");
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            return renderFormError("Enter a valid email address.");
        }
        if (String(pass).length < 8) {
            return renderFormError("Password must be at least 8 characters long.");
        }

        const existing = await user.findOne({
            $or: [{ username: formData.username }, { email: formData.email }]
        }).select("_id username email");
        if (existing) {
            return renderFormError(
                existing.username === formData.username
                    ? "This username is already in use. Choose another."
                    : "This email address is already registered.",
                409
            );
        }

        const nstudent = new user({
            username: formData.username,
            name: formData.name,
            mob: Number(formData.mob),
            email: formData.email,
            pass: await bcrypt.hash(pass, 12)
        });
        await nstudent.save();
        return res.redirect("/admin/alluser");
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).render("adminAddStudent.ejs", {
                errorMsg: "Username or email already exists.",
                formData: {
                    username: String(req.body.username || "").trim(),
                    name: String(req.body.name || "").trim(),
                    mob: String(req.body.mob || "").trim(),
                    email: String(req.body.email || "").trim()
                },
                adminUser: req.session.admin
            });
        }
        console.error("Add student error:", err);
        return res.status(500).send("Unable to add student. Please try again.");
    }
});

// ==============================
// ALL STUDENTS
// ==============================

app.get("/admin/alluser", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const stu = await user.find()
            .select("-pass")
            .sort({ name: 1 });

        res.render("alluser.ejs", {
            stu,
            adminUser: req.session.admin
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to load students");
    }
});

// ==============================
// ADD VIDEO PAGE
// ==============================

app.get("/admin/add-vid", isLoggedIn, isAdmin, (req, res) => {
    res.render("add.ejs", {
        adminUser: req.session.admin
    });
});

// ==============================
// ADD VIDEO / CONTENT
// ==============================

app.post("/admin/content", isLoggedIn, isAdmin, lessonUpload.fields([{ name: "videoFile", maxCount: 1 }, { name: "pdfFile", maxCount: 1 }]), async (req, res) => {
    try {
        const title = String(req.body.title || "").trim();
        const section = String(req.body.section || "").trim();
        let link = normalizeVideoLink(req.body.link);
        let pdfUrl = String(req.body.pdfUrl || "").trim();
        const videoFile = req.files?.videoFile?.[0];
        const pdfFile = req.files?.pdfFile?.[0];
        if (pdfFile && pdfFile.size > 25 * 1024 * 1024) { fs.unlink(pdfFile.path, () => {}); return res.status(400).send("PDF file must be 25 MB or smaller."); }
        if (videoFile) link = "/uploads/videos/" + videoFile.filename;
        if (pdfFile) pdfUrl = "/uploads/pdfs/" + pdfFile.filename;
        if (!title || !section || !req.body.index || section.length > 80 || (!link && !pdfUrl)) return res.status(400).send("Enter section, title, display order and at least one video or PDF.");
        await new data({ title, section, link, pdfUrl, pdfName: pdfFile?.originalname || "", contentType: link && pdfUrl ? "mixed" : pdfUrl ? "document" : "video", content: "", index: Number(req.body.index), Dis: String(req.body.Dis || "").trim() }).save();
        res.redirect("/admin/content");
    } catch (err) {
        console.error("Add video error:", err);
        res.status(500).send(err.message || "Unable to save video.");
    }
});

// ==============================
// EDIT CONTENT PAGE


// ==============================
// EDIT CONTENT PAGE


// ==============================
// EDIT CONTENT PAGE
// ==============================

app.get("/admin/edit/:id", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const tdata = await data.findById(req.params.id);

        if (!tdata) {
            return res.status(404).send("Content not found");
        }

        res.render("edit.ejs", {
            tdata,
            adminUser: req.session.admin
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to load content");
    }
});

// ==============================
// UPDATE CONTENT
// ==============================

app.put("/admin/:id", isLoggedIn, isAdmin, lessonUpload.fields([{ name: "videoFile", maxCount: 1 }, { name: "pdfFile", maxCount: 1 }]), async (req, res) => {
    try {
        const title = String(req.body.title || "").trim();
        const section = String(req.body.section || "").trim();
        let link = normalizeVideoLink(req.body.link);
        let pdfUrl = String(req.body.pdfUrl || "").trim();
        const existing = await data.findById(req.params.id);
        if (!existing) return res.status(404).send("Lesson not found.");
        const videoFile = req.files?.videoFile?.[0];
        const pdfFile = req.files?.pdfFile?.[0];
        if (pdfFile && pdfFile.size > 25 * 1024 * 1024) { fs.unlink(pdfFile.path, () => {}); return res.status(400).send("PDF file must be 25 MB or smaller."); }
        if (videoFile) link = "/uploads/videos/" + videoFile.filename;
        else if (!link) link = existing.link || "";
        if (pdfFile) pdfUrl = "/uploads/pdfs/" + pdfFile.filename;
        else if (!pdfUrl) pdfUrl = existing.pdfUrl || "";
        if (!title || !section || !req.body.index || section.length > 80 || (!link && !pdfUrl)) return res.status(400).send("Enter section, title, display order and at least one video or PDF.");
        await data.findByIdAndUpdate(req.params.id, { title, section, link, pdfUrl, pdfName: pdfFile?.originalname || existing.pdfName || "", contentType: link && pdfUrl ? "mixed" : pdfUrl ? "document" : "video", content: "", index: Number(req.body.index), Dis: String(req.body.Dis || "").trim() }, { runValidators: true });
        res.redirect("/admin/content");
    } catch (err) {
        console.error("Update video error:", err);
        res.status(500).send(err.message || "Unable to update video.");
    }
});

// ==============================
// CONTENT DETAILS


// ==============================
// CONTENT DETAILS


// ==============================
// CONTENT DETAILS
// ==============================

app.get("/admin/detail/:id", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const detail = await data.findById(req.params.id);
        if (!detail) return res.status(404).send("Content not found");
        res.render("details.ejs", {
            detail,
            videoEmbedUrl: getVideoEmbedUrl(detail.link),
            videoMimeType: getVideoMimeType(detail.link),
            adminUser: req.session.admin
        });
    } catch (err) {
        console.error("Admin content details error:", err);
        res.status(500).send("Unable to load details");
    }
});

app.delete("/admin/:id", isLoggedIn, isAdmin, async (req, res) => {
    try {
        await data.findByIdAndDelete(req.params.id);

        res.redirect("/admin/content");

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to delete content");
    }
});

// ==============================
// STUDENT DETAILS FOR ADMIN
// ==============================

app.get("/user/details/:id", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const student = await user.findById(req.params.id)
            .select("-pass");

        if (!student) {
            return res.status(404).send("Student not found");
        }

        res.render("userdetails.ejs", {
            student,
            adminUser: req.session.admin
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to load student details");
    }
});

// ==============================
// DELETE STUDENT
// ==============================

app.delete("/admin/alluser/:id", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const deletedStudent = await user.findByIdAndDelete(
            req.params.id
        );

        if (!deletedStudent) {
            return res.status(404).send("Student not found");
        }

        res.redirect("/admin/alluser");

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to delete student");
    }
});

// ==============================
// ADMIN PROFILE
// ==============================

app.get("/admin/Profile/:username", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const username = req.params.username;
        const sessionUser = req.session.admin;

        if (!sessionUser || sessionUser.username !== username) {
            return res.status(403).send("Unauthorized access");
        }

        const profile = await admin.findOne({ username });

        if (!profile) {
            return res.status(404).send("Admin not found");
        }

        res.render("adminProfile.ejs", {
            profile,
            adminUser: sessionUser
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to load admin profile");
    }
});

// ==============================
// UPDATE ADMIN PROFILE
// ==============================

app.put("/admin/Profile/:username", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const oldUsername = req.params.username;

        const newData = {
            name: req.body.name,
            email: req.body.email,
            mob: req.body.mob,
            username: req.body.username
        };

        const updatedAdmin = await admin.findOneAndUpdate(
            { username: oldUsername },
            newData,
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!updatedAdmin) {
            return res.status(404).send("Admin not found");
        }

        req.session.admin = {
            _id: updatedAdmin._id,
            name: updatedAdmin.name,
            username: updatedAdmin.username,
            email: updatedAdmin.email,
            mob: updatedAdmin.mob,
            role: updatedAdmin.role === "superadmin" ? "superadmin" : "admin"
        };
        req.session.adminRole = updatedAdmin.role === "superadmin" ? "superadmin" : "admin";

        // Legacy password-change URLs should no longer expose a password page.
        // Redirect users to their relevant dashboard.


        req.session.save((err) => {
            if (err) {
                console.error(err);
                return res.status(500).send("Session update failed");
            }

            res.redirect(`/admin/Profile/${updatedAdmin.username}`);
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to update admin profile");
    }
});

// ==============================
// USER REQUESTS
// ==============================

app.get("/admin/user/request", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const request = await idRequest.find();

        res.render("idRequest.ejs", {
            request,
            adminUser: req.session.admin
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to load requests");
    }
});

app.get("/admin/user/request/:id", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const profile = await idRequest.findById(req.params.id);

        if (!profile) {
            return res.status(404).send("Request not found");
        }

        res.render("reqDetail.ejs", {
            profile,
            adminUser: req.session.admin
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to load request");
    }
});

// ==============================
// APPROVE STUDENT REQUEST
// ==============================

app.post("/admin/user/request/:id", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const request = await idRequest.findById(req.params.id);

        if (!request) {
            return res.status(404).send("Student request not found");
        }

        const { username, name, mob, email, pass } = req.body;

        if (!username || !name || !mob || !email || !pass) {
            return res.status(400).send(
                "All student fields are required"
            );
        }

        if (!isValidMobile(mob)) {
            return res.status(400).send(
                "Enter a valid 10-digit mobile number"
            );
        }

        if (String(pass).length < 8) {
            return res.status(400).send(
                "Temporary password must be at least 8 characters long."
            );
        }

        const hashedPassword = await bcrypt.hash(pass, 12);

        const nuser = new user({
            username: username.trim(),
            name: name.trim(),
            mob: Number(mob),
            email: email.trim().toLowerCase(),
            pass: hashedPassword
        });

        await nuser.save();
        await idRequest.findByIdAndDelete(req.params.id);

        res.redirect("/admin/user/request");

    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).send("Username already exists");
        }

        console.error("Approve student error:", err);
        res.status(500).send("Unable to approve request");
    }
});

// ==============================
// STUDENT REGISTRATION PAGE
// ==============================

app.get("/register", (req, res) => {
    res.render("registerStu.ejs", { formData: {} });
});

// Registration requests are reviewed by Admin, who creates the final student password.
app.post("/register", async (req, res) => {
    const formData = {
        username: String(req.body.username || "").trim(),
        name: String(req.body.name || "").trim(),
        mob: String(req.body.mob || "").trim(),
        email: String(req.body.email || "").trim().toLowerCase()
    };
    const renderError = (errorMsg, status = 400) => res.status(status).render("registerStu.ejs", { errorMsg, formData });
    try {
        if (!formData.username || !formData.name || !formData.mob || !formData.email) return renderError("Please complete all fields.");
        if (formData.username.length < 3 || formData.username.length > 40 || formData.name.length > 100) return renderError("Username must be 3–40 characters and name must be under 100 characters.");
        if (!isValidMobile(formData.mob)) return renderError("Enter a valid 10-digit mobile number.");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) return renderError("Enter a valid email address.");
        if (await user.findOne({ $or: [{ username: formData.username }, { email: formData.email }] })) return renderError("This username or email is already registered.", 409);
        if (await idRequest.findOne({ $or: [{ username: formData.username }, { email: formData.email }] })) return renderError("A request with this username or email is already pending.", 409);
        const placeholderPassword = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 12);
        await idRequest.create({ ...formData, mob: Number(formData.mob), pass: placeholderPassword, aprove: false });
        return res.render("registerStu.ejs", { successMsg: "Your registration request has been submitted. Admin will review it and provide your student login details.", formData: {} });
    } catch (err) {
        console.error("Student registration error:", err);
        return renderError("We could not submit your request. Please try again.", 500);
    }
});

// ==============================
// PLAY VIDEO
// ==============================

app.get("/play/:id", isLoggedIn, isUser, async (req, res) => {
    try {
        const detail = await data.findById(req.params.id);
        const stu = req.session.user;
        if (!detail) return res.status(404).send("Video lesson not found.");
        res.render("play.ejs", {
            detail,
            stu,
            videoEmbedUrl: getVideoEmbedUrl(detail.link),
            videoMimeType: getVideoMimeType(detail.link)
        });
    } catch (err) {
        console.error("Play lesson error:", err);
        res.status(500).send("Unable to load video lesson");
    }
});

app.get("/Profile/:username", isLoggedIn, isUser, async (req, res) => {
    try {
        const username = req.params.username;
        const sessionUser = req.session.user;

        if (!sessionUser || sessionUser.username !== username) {
            return res.status(403).send("Unauthorized access");
        }

        const profile = await user.findOne({ username })
            .select("-pass");

        if (!profile) {
            return res.status(404).send("Student not found");
        }

        res.render("studentProfile.ejs", {
            profile,
            stu: sessionUser
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to load student profile");
    }
});

// ==============================
// UPDATE STUDENT PROFILE
// ==============================

app.put("/Profile/:username", isLoggedIn, isUser, async (req, res) => {
    try {
        const oldUsername = req.params.username;
        const sessionUser = req.session.user;

        if (!sessionUser || sessionUser.username !== oldUsername) {
            return res.status(403).send("Unauthorized access");
        }

        const newData = {
            name: req.body.name,
            email: req.body.email,
            mob: req.body.mob,
            username: req.body.username
        };

        const updatedUser = await user.findOneAndUpdate(
            { username: oldUsername },
            newData,
            {
                returnDocument: "after",
                runValidators: true
            }
        );

        if (!updatedUser) {
            return res.status(404).send("Student not found");
        }

        // Remove password before saving updated session
        const updatedSession = safeStudent(updatedUser);
        updatedSession.id = updatedUser.id;

        req.session.user = updatedSession;

        req.session.save((err) => {
            if (err) {
                console.error(err);
                return res.status(500).send("Session update failed");
            }

            res.redirect(`/Profile/${updatedUser.username}`);
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Unable to update profile");
    }
});

// ==============================
// STUDENT LOGOUT
// ==============================

app.get("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error(err);
            return res.status(500).send("Logout failed");
        }

        res.clearCookie("srlearning.sid");
        res.redirect("/");
    });
});

// ==============================
// ADMIN LOGOUT
// ==============================

app.get("/admin/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error(err);
            return res.status(500).send("Logout failed");
        }

        res.clearCookie("srlearning.sid");
        res.redirect("/admin");
    });
});

// ==============================
// START APPLICATION
// ==============================

main()
    .then(() => {
        app.listen(port, () => {
            console.log("----------------------------------");
            console.log("SR Learning Hub started");
            console.log(`URL: http://localhost:${port}`);
            console.log("----------------------------------");
        });
    })
    .catch((err) => {
        console.error("Application startup failed:", err);
        process.exit(1);
    });
