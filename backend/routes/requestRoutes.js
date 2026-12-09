
const express = require("express");

const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
    createRequest,
    getMyRequests,
    getMyQuota
} = require("../controllers/requestController");

// All routes require login
router.use(protect);

// Submit a new request
router.post("/", createRequest);

// View my submitted requests
router.get("/my-requests", getMyRequests);

// View my remaining quota
router.get("/my-quota", getMyQuota);

module.exports = router;
