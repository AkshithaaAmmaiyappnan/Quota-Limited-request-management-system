
const authService = require("../services/authService");

// USER REGISTRATION
const register = async (req, res) => {
    try {
        const result = await authService.registerUser(req.body);
        res.status(201).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message
        });
    }
};

// ADMIN REGISTRATION
const registerAdmin = async (req, res) => {
    try {
        const result = await authService.registerAdmin(req.body);
        res.status(201).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message
        });
    }
};

// USER AND ADMIN LOGIN
const login = async (req, res) => {
    try {
        const result = await authService.loginUser(req.body);
        res.status(200).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message
        });
    }
};

// LOGOUT AND TOKEN REVOCATION
const logout = async (req, res) => {
    try {
        const result = await authService.logoutUser(req.user._id);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({
            message: "Logout failed"
        });
    }
};

module.exports = {
    register,
    registerAdmin,
    login,
    logout
};
