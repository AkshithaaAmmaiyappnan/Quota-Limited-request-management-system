const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
    try {
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured");
            return res.status(500).json({
                message: "Server authentication configuration error"
            });
        }

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Access denied. Please login."
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                message: "Invalid or expired token"
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded.id || !Number.isInteger(decoded.tokenVersion)) {
            return res.status(401).json({
                message: "Invalid or expired token"
            });
        }

        const user = await User.findById(decoded.id);

        if (!user || user.tokenVersion !== decoded.tokenVersion) {
            return res.status(401).json({
                message: "Session expired. Please login again."
            });
        }

        req.user = user;
        return next();

    } catch (error) {
        if (error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError" ||
            error.name === "NotBeforeError") {
            return res.status(401).json({
                message: "Invalid or expired token"
            });
        }

        console.error("Authentication middleware error:", error.message);

        return res.status(500).json({
            message: "Authentication service temporarily unavailable"
        });
    }
};

module.exports = protect;