
const express = require("express");

const router = express.Router();

const {
    register,
    login,
    logout
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");

// USER REGISTRATION
router.post("/register", register);

// USER LOGIN
router.post("/login", login);

// USER LOGOUT
router.post("/logout", protect, logout);

module.exports = router;
