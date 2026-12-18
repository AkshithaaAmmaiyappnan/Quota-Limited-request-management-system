
const express = require("express");
const router = express.Router();

const {
    register,
    registerAdmin,
    login,
    logout
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");
const adminOnly = require("../middleware/roleMiddleware");

// USER REGISTRATION
router.post("/register", register);

// USER AND ADMIN LOGIN
router.post("/login", login);

// ADMIN REGISTRATION - EXISTING ADMIN ONLY
router.post("/admin-register", protect, adminOnly("ADMIN"), registerAdmin);
// LOGOUT
router.post("/logout", protect, logout);

module.exports = router;
