
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/roleMiddleware");

const {
    getAllUsers,
    getAllRequests,
    assignQuota,
    approveRequest,
    rejectRequest,
    cancelRequest,
    getUsageReport
} = require("../controllers/adminController");

router.use(protect, adminOnly("ADMIN"));

router.get("/users", getAllUsers);
router.get("/requests", getAllRequests);
router.put("/assign-quota", assignQuota);
router.put("/approve/:requestId", approveRequest);
router.put("/reject/:requestId", rejectRequest);
router.put("/cancel/:requestId", cancelRequest);
router.get("/usage-report", getUsageReport);

module.exports = router;
