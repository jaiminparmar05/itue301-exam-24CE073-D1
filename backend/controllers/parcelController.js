const mongoose = require("mongoose");
const Parcel = require("../models/Parcel");
const Hub = require("../models/Hub");
const Customer = require("../models/Customer");
const generateTrackingId = require("../utils/generateTrackingId");
const parcelEvents = require("../events/parcelEvents");

const FLOW = ["booked", "in-transit", "out-for-delivery", "delivered"];

function calculateCharge(weightKg, serviceType) {
  const baseCharge = 50 + 20 * Number(weightKg);
  const total = serviceType === "express" ? baseCharge * 1.5 : baseCharge;
  return Math.round(total);
}

async function createUniqueTrackingId() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateTrackingId();
    const existing = await Parcel.exists({ trackingId: candidate });
    if (!existing) {
      return candidate;
    }
  }
  return `${generateTrackingId()}${Math.floor(10 + Math.random() * 90)}`;
}

async function bookParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    if (!mongoose.Types.ObjectId.isValid(originHubId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid originHubId.",
      });
    }

    const originHub = await Hub.findById(originHubId);
    if (!originHub) {
      return res.status(400).json({
        success: false,
        message: "Selected origin hub does not exist.",
      });
    }

    if (!originHub.isOperational) {
      return res.status(400).json({
        success: false,
        message: "Selected origin hub is currently not operational.",
      });
    }

    const charge = calculateCharge(weightKg, serviceType);
    const trackingId = await createUniqueTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: originHub._id,
      destinationCity: destinationCity.trim(),
      weightKg: Number(weightKg),
      serviceType,
      charge,
      status: "booked",
    });

    await parcel.populate("originHubId", "name city");

    const customer = await Customer.findById(req.user.id).select("email").lean();
    parcelEvents.emit("parcel-booked", {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      email: customer?.email || "customer@swiftparcel.local",
    });

    return res.status(201).json({
      success: true,
      message: "Parcel booked successfully",
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}

async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate("originHubId", "name city");

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
}

async function getAllParcelsForAgent(req, res, next) {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate("originHubId", "name city")
      .populate("customerId", "name email");

    return res.status(200).json({
      success: true,
      parcels,
    });
  } catch (err) {
    return next(err);
  }
}

async function cancelParcel(req, res, next) {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: "Parcel not found.",
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you can only cancel your own parcels.",
      });
    }

    if (parcel.status !== "booked") {
      return res.status(400).json({
        success: false,
        message: `Parcel cannot be cancelled when status is '${parcel.status}'.`,
      });
    }

    parcel.status = "cancelled";
    await parcel.save();
    await parcel.populate("originHubId", "name city");

    return res.status(200).json({
      success: true,
      message: "Parcel cancelled successfully",
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateParcelStatus(req, res, next) {
  try {
    const { status: nextStatus } = req.body || {};

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: "Parcel not found.",
      });
    }

    const currentIndex = FLOW.indexOf(parcel.status);
    const newIndex = FLOW.indexOf(nextStatus);

    if (currentIndex === -1 || newIndex === -1 || newIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${parcel.status}' to '${nextStatus}'.`,
      });
    }

    parcel.status = nextStatus;
    await parcel.save();
    await parcel.populate("originHubId", "name city");
    await parcel.populate("customerId", "name email");

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to '${parcel.status}'.`,
      parcel,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  bookParcel,
  getMyParcels,
  getAllParcelsForAgent,
  cancelParcel,
  updateParcelStatus,
};
