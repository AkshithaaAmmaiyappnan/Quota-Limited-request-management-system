
const express = require("express");
const router = express.Router();
const protect = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
    createRequest,
    getMyRequests,
    getMyQuota
} = require("../controllers/requestController");

// All routes require login
router.use(protect);

// Only USER can access these routes
router.use(roleMiddleware("USER"));

router.post("/", createRequest);
router.get("/my-requests", getMyRequests);
router.get("/my-quota", getMyQuota);

module.exports = router;
