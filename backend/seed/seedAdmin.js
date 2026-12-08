require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Customer = require("../models/Customer");

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "SwiftParcel Admin";

  if (!email || !password) {
    console.error(
      "Error: ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required to run seedAdmin."
    );
    process.exit(1);
  }

  try {
    await connectDB(process.env.MONGO_URI);

    const existing = await Customer.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      existing.role = "admin";
      existing.isActive = true;
      existing.name = name;
      existing.password = password;
      await existing.save();
      console.log(`Updated existing admin account: ${existing.email}`);
    } else {
      const admin = await Customer.create({
        name,
        email: email.toLowerCase().trim(),
        password,
        role: "admin",
        isActive: true,
      });
      console.log(`Created admin account: ${admin.email}`);
    }

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error("Failed to seed admin:", err.message);
    process.exit(1);
  }
}

seedAdmin();
