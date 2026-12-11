
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");

const Admin = require("./modles/admin");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise(resolve => rl.question(question, answer => {
    resolve(answer.trim());
  }));
}

function askPassword() {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || !process.stdin.setRawMode) {
      reject(new Error("Please run this script directly in Windows CMD."));
      return;
    }

    process.stdout.write("Admin password (hidden): ");
    let password = "";

    process.stdin.setRawMode(true);
    process.stdin.resume();

    function onData(key) {
      const value = key.toString();

      if (value === "\u0003") {
        process.stdin.setRawMode(false);
        process.exit(1);
      }

      if (value === "\r" || value === "\n") {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(password);
      } else if (value === "\u007f" || value === "\b") {
        password = password.slice(0, -1);
      } else if (value >= " ") {
        password += value;
      }
    }

    process.stdin.on("data", onData);
  });
}

async function main() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI missing in .env file.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const count = await Admin.countDocuments();

    if (count > 0) {
      console.log("An Admin account already exists. Setup stopped.");
      return;
    }

    const name = await ask("Admin full name: ");
    const username = await ask("Admin username: ");
    const email = await ask("Admin email: ");
    const mob = await ask("Mobile number: ");

    rl.close();

    const password = await askPassword();

    if (!name || !username || !email || !/^\d{10}$/.test(mob)) {
      throw new Error("Please enter valid details. Mobile must be 10 digits.");
    }

    if (password.length < 12) {
      throw new Error("Password must be at least 12 characters.");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await Admin.create({
      name,
      username,
      email,
      mob: Number(mob),
      pass: hashedPassword
    });

    console.log("\nAdmin account created successfully!");
  } catch (error) {
    console.error("\nSetup error:", error.message);
  } finally {
    if (rl) rl.close();
    await mongoose.disconnect().catch(() => {});
  }
}

main();
