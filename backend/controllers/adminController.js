const mongoose = require("mongoose");
const Customer = require("../models/Customer");
const Parcel = require("../models/Parcel");
const Hub = require("../models/Hub");
const AdminActivity = require("../models/AdminActivity");
const cache = require("../config/cache");

const HUBS_CACHE_KEY = "hubs:all";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PINCODE_REGEX = /^\d{6}$/;

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

async function logActivity({ adminId, action, targetType, targetId, description }) {
  try {
    await AdminActivity.create({
      adminId,
      action,
      targetType,
      targetId,
      description,
    });
  } catch (err) {
    console.error("[ADMIN_ACTIVITY] Failed to record activity:", err.message);
  }
}

// GET /api/v1/admin/dashboard
async function getDashboardStats(req, res, next) {
  try {
    const [userCounts, parcelStats, hubCounts] = await Promise.all([
      Customer.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
      Parcel.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [
                  { $ne: ["$status", "cancelled"] },
                  { $ifNull: ["$charge", 0] },
                  0,
                ],
              },
            },
          },
        },
      ]),
      Hub.aggregate([{ $group: { _id: "$isOperational", count: { $sum: 1 } } }]),
    ]);

    const roleMap = Object.fromEntries(userCounts.map((u) => [u._id, u.count]));
    const statusMap = Object.fromEntries(parcelStats.map((p) => [p._id, p.count]));
    const totalRevenue = parcelStats.reduce((sum, p) => sum + (p.revenue || 0), 0);
    const totalParcels = parcelStats.reduce((sum, p) => sum + (p.count || 0), 0);

    const operationalHubs = hubCounts.find((h) => h._id === true)?.count || 0;
    const nonOperationalHubs = hubCounts.find((h) => h._id === false)?.count || 0;

    return res.status(200).json({
      success: true,
      data: {
        totalCustomers: roleMap.customer || 0,
        totalAgents: roleMap.agent || 0,
        totalParcels,
        bookedParcels: statusMap.booked || 0,
        inTransitParcels: statusMap["in-transit"] || 0,
        outForDeliveryParcels: statusMap["out-for-delivery"] || 0,
        deliveredParcels: statusMap.delivered || 0,
        cancelledParcels: statusMap.cancelled || 0,
        totalHubs: operationalHubs + nonOperationalHubs,
        operationalHubs,
        nonOperationalHubs,
        totalRevenue,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/v1/admin/customers
async function getCustomers(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const allowedSort = ["createdAt", "name", "email"];
    const sortBy = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : "createdAt";
    const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;

    const filter = { role: "customer" };
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [customers, total] = await Promise.all([
      Customer.find(filter)
        .select("-password")
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean(),
      Customer.countDocuments(filter),
    ]);

    const customerIds = customers.map((c) => c._id);
    const parcelCounts = customerIds.length
      ? await Parcel.aggregate([
          { $match: { customerId: { $in: customerIds } } },
          { $group: { _id: "$customerId", count: { $sum: 1 } } },
        ])
      : [];
    const countMap = Object.fromEntries(parcelCounts.map((p) => [p._id.toString(), p.count]));

    const enriched = customers.map((c) => ({
      ...c,
      isActive: c.isActive !== false,
      parcelCount: countMap[c._id.toString()] || 0,
    }));

    return res.status(200).json({
      success: true,
      data: enriched,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/v1/admin/customers/:id
async function getCustomerById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid customer ID." });
    }

    const customer = await Customer.findOne({ _id: id, role: "customer" })
      .select("-password")
      .lean();
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found." });
    }

    const parcels = await Parcel.find({ customerId: customer._id })
      .sort({ createdAt: -1 })
      .populate("originHubId", "name city pincode")
      .lean();

    return res.status(200).json({
      success: true,
      data: {
        customer: { ...customer, isActive: customer.isActive !== false },
        parcels,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/v1/admin/customers/:id/status
async function updateCustomerStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid customer ID." });
    }

    if (id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own account.",
      });
    }

    const customer = await Customer.findOne({ _id: id, role: "customer" }).select("-password");
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found." });
    }

    if (typeof req.body?.isActive === "boolean") {
      customer.isActive = req.body.isActive;
    } else {
      customer.isActive = customer.isActive === false;
    }
    await customer.save();

    await logActivity({
      adminId: req.user.id,
      action: customer.isActive ? "CUSTOMER_ACTIVATED" : "CUSTOMER_DEACTIVATED",
      targetType: "customer",
      targetId: customer._id,
      description: `${customer.isActive ? "Activated" : "Deactivated"} customer ${customer.name} (${customer.email})`,
    });

    return res.status(200).json({
      success: true,
      message: `Customer ${customer.isActive ? "activated" : "deactivated"} successfully.`,
      data: customer,
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/v1/admin/agents
async function getAgents(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const filter = { role: "agent" };
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [agents, total] = await Promise.all([
      Customer.find(filter)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Customer.countDocuments(filter),
    ]);

    const normalized = agents.map((a) => ({
      ...a,
      isActive: a.isActive !== false,
    }));

    return res.status(200).json({
      success: true,
      data: normalized,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/v1/admin/agents
async function createAgent(req, res, next) {
  try {
    const rawName = req.body?.name;
    const rawEmail = req.body?.email;
    const rawPhone = req.body?.phone;
    const password = req.body?.password;

    const name = typeof rawName === "string" ? rawName.trim() : "";
    const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    const phone = typeof rawPhone === "string" ? rawPhone.trim() : "";

    if (!name) {
      return res.status(400).json({ success: false, message: "Agent name is required." });
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ success: false, message: "Please provide a valid email address." });
    }
    if (!phone) {
      return res.status(400).json({ success: false, message: "Phone number is required." });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({
        success: false,
        message: "Password must include at least one letter and one number.",
      });
    }

    const agent = await Customer.create({
      name,
      email,
      phone,
      password,
      role: "agent", // Forced server-side
      isActive: true,
    });

    await logActivity({
      adminId: req.user.id,
      action: "AGENT_CREATED",
      targetType: "agent",
      targetId: agent._id,
      description: `Created delivery agent ${agent.name} (${agent.email})`,
    });

    return res.status(201).json({
      success: true,
      message: "Delivery agent created successfully.",
      data: {
        _id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        role: agent.role,
        isActive: agent.isActive,
        createdAt: agent.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/v1/admin/agents/:id
async function getAgentById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid agent ID." });
    }

    const agent = await Customer.findOne({ _id: id, role: "agent" })
      .select("-password")
      .lean();
    if (!agent) {
      return res.status(404).json({ success: false, message: "Delivery agent not found." });
    }

    return res.status(200).json({
      success: true,
      data: { ...agent, isActive: agent.isActive !== false },
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/v1/admin/agents/:id/status
async function updateAgentStatus(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid agent ID." });
    }

    const agent = await Customer.findOne({ _id: id, role: "agent" }).select("-password");
    if (!agent) {
      return res.status(404).json({ success: false, message: "Delivery agent not found." });
    }

    if (typeof req.body?.isActive === "boolean") {
      agent.isActive = req.body.isActive;
    } else {
      agent.isActive = agent.isActive === false;
    }
    await agent.save();

    await logActivity({
      adminId: req.user.id,
      action: agent.isActive ? "AGENT_ACTIVATED" : "AGENT_DEACTIVATED",
      targetType: "agent",
      targetId: agent._id,
      description: `${agent.isActive ? "Activated" : "Deactivated"} delivery agent ${agent.name} (${agent.email})`,
    });

    return res.status(200).json({
      success: true,
      message: `Delivery agent ${agent.isActive ? "activated" : "deactivated"} successfully.`,
      data: agent,
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/v1/admin/parcels
async function getParcels(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
    const serviceType = typeof req.query.serviceType === "string" ? req.query.serviceType.trim() : "";
    const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;

    const filter = {};
    if (search) {
      filter.trackingId = new RegExp(escapeRegex(search), "i");
    }
    if (status && status !== "all") {
      filter.status = status;
    }
    if (serviceType && serviceType !== "all") {
      filter.serviceType = serviceType;
    }

    const [parcels, total] = await Promise.all([
      Parcel.find(filter)
        .sort({ createdAt: sortOrder })
        .skip(skip)
        .limit(limit)
        .populate("customerId", "name email phone")
        .populate("originHubId", "name city pincode")
        .lean(),
      Parcel.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: parcels,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/v1/admin/parcels/:id
async function getParcelById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid parcel ID." });
    }

    const parcel = await Parcel.findById(id)
      .populate("customerId", "name email phone")
      .populate("originHubId", "name city pincode")
      .lean();
    if (!parcel) {
      return res.status(404).json({ success: false, message: "Parcel not found." });
    }

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/v1/admin/hubs
async function getHubs(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const filter = {};
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { city: regex }, { pincode: regex }];
    }

    const [hubs, total] = await Promise.all([
      Hub.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean(),
      Hub.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: hubs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// POST /api/v1/admin/hubs
async function createHub(req, res, next) {
  try {
    const rawName = req.body?.name;
    const rawCity = req.body?.city;
    const rawPincode = req.body?.pincode;
    const isOperational = req.body?.isOperational;

    const name = typeof rawName === "string" ? rawName.trim() : "";
    const city = typeof rawCity === "string" ? rawCity.trim() : "";
    const pincode = typeof rawPincode === "string" ? rawPincode.trim() : "";

    if (!name) {
      return res.status(400).json({ success: false, message: "Hub name is required." });
    }
    if (!city) {
      return res.status(400).json({ success: false, message: "City is required." });
    }
    if (!PINCODE_REGEX.test(pincode)) {
      return res.status(400).json({ success: false, message: "Pincode must be a 6-digit number." });
    }
    if (isOperational !== undefined && typeof isOperational !== "boolean") {
      return res.status(400).json({ success: false, message: "isOperational must be a boolean." });
    }

    const duplicate = await Hub.findOne({ name, pincode });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "A hub with the same name and pincode already exists.",
      });
    }

    const hub = await Hub.create({
      name,
      city,
      pincode,
      isOperational: isOperational !== undefined ? isOperational : true,
    });

    cache.del(HUBS_CACHE_KEY);

    await logActivity({
      adminId: req.user.id,
      action: "HUB_CREATED",
      targetType: "hub",
      targetId: hub._id,
      description: `Created hub ${hub.name} (${hub.city} - ${hub.pincode})`,
    });

    return res.status(201).json({
      success: true,
      message: "Hub created successfully.",
      data: hub,
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /api/v1/admin/hubs/:id
async function updateHub(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid hub ID." });
    }

    const hub = await Hub.findById(id);
    if (!hub) {
      return res.status(404).json({ success: false, message: "Hub not found." });
    }

    const { name, city, pincode, isOperational } = req.body || {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ success: false, message: "Hub name must be a non-empty string." });
      }
      hub.name = name.trim();
    }
    if (city !== undefined) {
      if (typeof city !== "string" || !city.trim()) {
        return res.status(400).json({ success: false, message: "City must be a non-empty string." });
      }
      hub.city = city.trim();
    }
    if (pincode !== undefined) {
      if (typeof pincode !== "string" || !PINCODE_REGEX.test(pincode.trim())) {
        return res.status(400).json({ success: false, message: "Pincode must be a 6-digit number." });
      }
      hub.pincode = pincode.trim();
    }
    if (isOperational !== undefined) {
      if (typeof isOperational !== "boolean") {
        return res.status(400).json({ success: false, message: "isOperational must be a boolean." });
      }
      hub.isOperational = isOperational;
    }

    const duplicate = await Hub.findOne({
      _id: { $ne: hub._id },
      name: hub.name,
      pincode: hub.pincode,
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "Another hub with the same name and pincode already exists.",
      });
    }

    await hub.save();
    cache.del(HUBS_CACHE_KEY);

    await logActivity({
      adminId: req.user.id,
      action: "HUB_UPDATED",
      targetType: "hub",
      targetId: hub._id,
      description: `Updated hub ${hub.name} (${hub.city} - ${hub.pincode}, operational: ${hub.isOperational})`,
    });

    return res.status(200).json({
      success: true,
      message: "Hub updated successfully.",
      data: hub,
    });
  } catch (err) {
    return next(err);
  }
}

// DELETE /api/v1/admin/hubs/:id
async function deleteHub(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid hub ID." });
    }

    const hub = await Hub.findById(id);
    if (!hub) {
      return res.status(404).json({ success: false, message: "Hub not found." });
    }

    const hasParcels = await Parcel.exists({ originHubId: hub._id });
    if (hasParcels) {
      return res.status(409).json({
        success: false,
        message: "Cannot delete hub because existing parcels reference it.",
      });
    }

    await hub.deleteOne();
    cache.del(HUBS_CACHE_KEY);

    await logActivity({
      adminId: req.user.id,
      action: "HUB_DELETED",
      targetType: "hub",
      targetId: hub._id,
      description: `Deleted hub ${hub.name} (${hub.city} - ${hub.pincode})`,
    });

    return res.status(200).json({
      success: true,
      message: "Hub deleted successfully.",
    });
  } catch (err) {
    return next(err);
  }
}

// GET /api/v1/admin/activity
async function getActivityLogs(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const [logs, total] = await Promise.all([
      AdminActivity.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("adminId", "name email")
        .lean(),
      AdminActivity.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      data: logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDashboardStats,
  getCustomers,
  getCustomerById,
  updateCustomerStatus,
  getAgents,
  createAgent,
  getAgentById,
  updateAgentStatus,
  getParcels,
  getParcelById,
  getHubs,
  createHub,
  updateHub,
  deleteHub,
  getActivityLogs,
};
