
const express = require("express");

const router = express.Router();

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/roleMiddleware");

const {
    getAllUsers,
    assignQuota,
    getUsageReport
} = require("../controllers/adminController");

// All routes require ADMIN login
router.use(protect, adminOnly);

// View all users
router.get("/users", getAllUsers);

// Assign quota
router.put("/assign-quota", assignQuota);

// View usage report
router.get("/usage-report", getUsageReport);

module.exports = router;
