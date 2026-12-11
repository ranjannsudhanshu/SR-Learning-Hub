require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const Admin = require("./modles/admin.js");

(async () => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (label) => new Promise(resolve => rl.question(label, resolve));
  try {
    if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI missing from .env");
    await mongoose.connect(process.env.MONGODB_URI);
    const username = (await ask("Existing admin username to promote to Super Admin: ")).trim();
    if (!username) throw new Error("Username is required.");
    const account = await Admin.findOne({ username });
    if (!account) throw new Error("Admin account not found. Create the first admin account before running this script.");
    account.role = "superadmin";
    await account.save();
    console.log("Super Admin role assigned successfully to:", username);
  } catch (err) {
    console.error("Super Admin setup failed:", err.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await mongoose.disconnect().catch(() => {});
  }
})();
