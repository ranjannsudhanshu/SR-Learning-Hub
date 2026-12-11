
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const Admin = require("./modles/admin");

async function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const username = await new Promise(resolve =>
    rl.question("Admin username: ", answer => resolve(answer.trim()))
  );

  rl.close();

  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const record = await Admin.findOne({ username });

    if (!record) {
      console.log("RESULT: Admin account not found.");
      return;
    }

    console.log("RESULT: Admin account found.");
    console.log("Password hash format:", record.pass.startsWith("$2") ? "Bcrypt" : "Not bcrypt");

    if (!process.stdin.isTTY || !process.stdin.setRawMode) {
      console.log("Run this directly in Windows CMD.");
      return;
    }

    let password = "";
    process.stdout.write("Enter Admin password (hidden): ");

    process.stdin.setRawMode(true);
    process.stdin.resume();

    await new Promise(resolve => {
      function onData(key) {
        const value = key.toString();

        if (value === "\u0003") process.exit(1);

        if (value === "\r" || value === "\n") {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdin.removeListener("data", onData);
          process.stdout.write("\n");
          resolve();
        } else if (value === "\u007f" || value === "\b") {
          password = password.slice(0, -1);
        } else if (value >= " ") {
          password += value;
        }
      }

      process.stdin.on("data", onData);
    });

    const matched = await bcrypt.compare(password, record.pass);
    console.log("Password verification:", matched ? "MATCH" : "NO MATCH");

  } catch (error) {
    console.log("Diagnostic error:", error.message);
  } finally {
    await mongoose.disconnect().catch(() => {});
  }
}

main();
