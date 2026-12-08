const express = require("express");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const {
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
} = require("../controllers/adminController");

const router = express.Router();

// All admin endpoints require authenticated admin role
router.use(authGuard, authorize("admin"));

router.get("/dashboard", getDashboardStats);

router.get("/customers", getCustomers);
router.get("/customers/:id", getCustomerById);
router.patch("/customers/:id/status", updateCustomerStatus);

router.get("/agents", getAgents);
router.post("/agents", createAgent);
router.get("/agents/:id", getAgentById);
router.patch("/agents/:id/status", updateAgentStatus);

router.get("/parcels", getParcels);
router.get("/parcels/:id", getParcelById);

router.get("/hubs", getHubs);
router.post("/hubs", createHub);
router.patch("/hubs/:id", updateHub);
router.delete("/hubs/:id", deleteHub);

router.get("/activity", getActivityLogs);

module.exports = router;
