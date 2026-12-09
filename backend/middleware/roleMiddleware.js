
const adminOnly = (req, res, next) => {
    if (req.user && req.user.role === "ADMIN") {
        return next();
    }

    return res.status(403).json({
        message: "Access denied. Admin permission required."
    });
};

module.exports = adminOnly;
