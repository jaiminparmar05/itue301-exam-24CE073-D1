require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Hub = require("../models/Hub");

const HUBS = [
  {
    name: "Ahmedabad Central Hub",
    city: "Ahmedabad",
    pincode: "380001",
    isOperational: true,
  },
  {
    name: "Surat Main Hub",
    city: "Surat",
    pincode: "395003",
    isOperational: true,
  },
  {
    name: "Vadodara Regional Hub",
    city: "Vadodara",
    pincode: "390001",
    isOperational: false,
  },
];

async function seedHubs() {
  try {
    await connectDB(process.env.MONGO_URI);

    for (const hub of HUBS) {
      await Hub.findOneAndUpdate(
        { name: hub.name, pincode: hub.pincode },
        { $set: hub },
        { upsert: true, returnDocument: "after", runValidators: true }
      );
    }

    const total = await Hub.countDocuments();
    console.log(`Hub seeding complete. Total hubs in database: ${total}`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error("Failed to seed hubs:", err.message);
    process.exit(1);
  }
}

seedHubs();
