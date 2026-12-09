
const User = require("../models/User");
const Request = require("../models/Request");

// VIEW ALL USERS
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find({ role: "USER" })
            .select("-password");

        res.status(200).json({
            message: "Users fetched successfully",
            users
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch users",
            error: error.message
        });
    }
};


// ASSIGN QUOTA TO A USER
const assignQuota = async (req, res) => {
    try {
        const { userId, quotaLimit } = req.body;

        if (!userId || quotaLimit === undefined) {
            return res.status(400).json({
                message: "User ID and quota limit are required"
            });
        }

        const limit = Number(quotaLimit);

        if (!Number.isSafeInteger(limit) || limit < 0) {
            return res.status(400).json({
                message: "Quota must be a non-negative whole number"
            });
        }

        const user = await User.findOne({
            _id: userId,
            role: "USER"
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (limit < user.quotaUsed) {
            return res.status(400).json({
                message: "New quota cannot be less than quota already used"
            });
        }

        user.quotaLimit = limit;
        await user.save();

        res.status(200).json({
            message: "Quota assigned successfully",
            user: {
                id: user._id,
                name: user.name,
                quotaLimit: user.quotaLimit,
                quotaUsed: user.quotaUsed,
                quotaRemaining: user.quotaLimit - user.quotaUsed
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to assign quota",
            error: error.message
        });
    }
};


// VIEW REQUEST USAGE REPORT
const getUsageReport = async (req, res) => {
    try {
        const report = await User.find({ role: "USER" })
            .select("name email quotaLimit quotaUsed");

        const totalRequests = await Request.countDocuments();

        res.status(200).json({
            message: "Usage report fetched successfully",
            totalRequests,
            users: report.map(user => ({
                id: user._id,
                name: user.name,
                email: user.email,
                quotaLimit: user.quotaLimit,
                quotaUsed: user.quotaUsed,
                quotaRemaining: user.quotaLimit - user.quotaUsed
            }))
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch usage report",
            error: error.message
        });
    }
};


module.exports = {
    getAllUsers,
    assignQuota,
    getUsageReport
};
