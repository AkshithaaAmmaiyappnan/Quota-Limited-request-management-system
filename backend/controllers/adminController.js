
const mongoose = require("mongoose");
const User = require("../models/User");
const Request = require("../models/Request");
const Quota = require("../models/Quota");

// VIEW ALL USERS
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find({ role: "USER" }).select("-password");
        res.status(200).json({ message: "Users fetched successfully", users });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch users", error: error.message });
    }
};

// VIEW ALL REQUESTS
const getAllRequests = async (req, res) => {
    try {
        const requests = await Request.find()
            .populate("user", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "All requests fetched successfully",
            requests
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch requests",
            error: error.message
        });
    }
};

// ASSIGN YEARLY QUOTA
const assignQuota = async (req, res) => {
    let session;
    try {
        session = await mongoose.startSession();
        const { userId, quotaLimit } = req.body;
        const year = new Date().getFullYear();

        if (!userId || quotaLimit === undefined) {
            return res.status(400).json({ message: "User ID and quota limit are required" });
        }
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const limit = Number(quotaLimit);
        if (!Number.isSafeInteger(limit) || limit < 0) {
            return res.status(400).json({ message: "Quota must be a non-negative whole number" });
        }

        const user = await User.findOne({ _id: userId, role: "USER" });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        let updatedQuota;

        await session.withTransaction(async () => {
            const existingQuota = await Quota.findOne({ user: userId, year }).session(session);

            if (existingQuota && limit < existingQuota.quotaUsed) {
                const error = new Error("Quota cannot be less than quota already used");
                error.statusCode = 400;
                throw error;
            }

            updatedQuota = await Quota.findOneAndUpdate(
                { user: userId, year },
                { $set: { quotaLimit: limit }, $setOnInsert: { quotaUsed: 0 } },
                { new: true, upsert: true, runValidators: true, session }
            );
        });

        res.status(200).json({
            message: "Yearly quota assigned successfully",
            quota: {
                user: user.name,
                year: updatedQuota.year,
                quotaLimit: updatedQuota.quotaLimit,
                quotaUsed: updatedQuota.quotaUsed,
                quotaRemaining: updatedQuota.quotaLimit - updatedQuota.quotaUsed
            }
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to assign quota"
        });
    } finally {
        if (session) await session.endSession();
    }
};

// APPROVE A REQUEST
const approveRequest = async (req, res) => {
    let session;
    try {
        session = await mongoose.startSession();

        if (!mongoose.Types.ObjectId.isValid(req.params.requestId)) {
            return res.status(400).json({ message: "Invalid request ID" });
        }

        let result;

        await session.withTransaction(async () => {
            const request = await Request.findById(req.params.requestId).session(session);

            if (!request) {
                const error = new Error("Request not found");
                error.statusCode = 404;
                throw error;
            }
            if (request.status !== "PENDING") {
                const error = new Error("Only pending requests can be approved");
                error.statusCode = 409;
                throw error;
            }

            const year = new Date().getFullYear();

            const quota = await Quota.findOneAndUpdate(
                {
                    user: request.user,
                    year,
                    $expr: { $lt: ["$quotaUsed", "$quotaLimit"] }
                },
                { $inc: { quotaUsed: 1 } },
                { new: true, session }
            );

            if (!quota) {
                const error = new Error("User has no remaining quota for this year");
                error.statusCode = 403;
                throw error;
            }

            request.status = "APPROVED";
            request.approvedBy = req.user._id;
            request.approvedAt = new Date();
            request.quotaYear = year;
            request.quotaRecord = quota._id;
            request.quotaDeducted = true;
            await request.save({ session });

            result = {
                request,
                quotaRemaining: quota.quotaLimit - quota.quotaUsed
            };
        });

        res.status(200).json({
            message: "Request approved and quota deducted successfully",
            ...result
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to approve request"
        });
    } finally {
        if (session) await session.endSession();
    }
};

// REJECT A REQUEST
const rejectRequest = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.requestId)) {
            return res.status(400).json({ message: "Invalid request ID" });
        }

        const request = await Request.findOneAndUpdate(
            { _id: req.params.requestId, status: "PENDING" },
            {
                $set: {
                    status: "REJECTED",
                    rejectedBy: req.user._id,
                    rejectedAt: new Date()
                }
            },
            { new: true }
        );

        if (!request) {
            const existing = await Request.findById(req.params.requestId);
            return res.status(existing ? 409 : 404).json({
                message: existing ? "Only pending requests can be rejected" : "Request not found"
            });
        }

        res.status(200).json({
            message: "Request rejected successfully. No quota was deducted.",
            request
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to reject request", error: error.message });
    }
};

// CANCEL AN APPROVED REQUEST
const cancelRequest = async (req, res) => {
    let session;
    try {
        session = await mongoose.startSession();

        if (!mongoose.Types.ObjectId.isValid(req.params.requestId)) {
            return res.status(400).json({ message: "Invalid request ID" });
        }

        let cancelledRequest;

        await session.withTransaction(async () => {
            const request = await Request.findById(req.params.requestId).session(session);

            if (!request) {
                const error = new Error("Request not found");
                error.statusCode = 404;
                throw error;
            }
            if (request.status !== "APPROVED" || !request.quotaDeducted || !request.quotaRecord) {
                const error = new Error("Only approved requests with deducted quota can be cancelled");
                error.statusCode = 409;
                throw error;
            }

            const quota = await Quota.findOneAndUpdate(
                { _id: request.quotaRecord, quotaUsed: { $gt: 0 } },
                { $inc: { quotaUsed: -1 } },
                { new: true, session }
            );

            if (!quota) {
                const error = new Error("Original quota record could not be restored");
                error.statusCode = 409;
                throw error;
            }

            request.status = "CANCELLED";
            request.cancelledBy = req.user._id;
            request.cancelledAt = new Date();
            request.quotaDeducted = false;
            await request.save({ session });

            cancelledRequest = {
                request,
                restoredYear: quota.year,
                quotaRemaining: quota.quotaLimit - quota.quotaUsed
            };
        });

        res.status(200).json({
            message: "Request cancelled and original quota restored successfully",
            ...cancelledRequest
        });
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to cancel request"
        });
    } finally {
        if (session) await session.endSession();
    }
};

// VIEW YEARLY USAGE REPORT
const getUsageReport = async (req, res) => {
    try {
        const year = Number(req.query.year || new Date().getFullYear());

        if (!Number.isSafeInteger(year) || year < 2000) {
            return res.status(400).json({ message: "Invalid year" });
        }

        const quotas = await Quota.find({ year }).populate("user", "name email");

        const totalActiveQuotaDeductions = await Request.countDocuments({
            quotaYear: year,
            quotaDeducted: true
        });

        const users = quotas.filter(quota => quota.user).map(quota => ({
            id: quota.user._id,
            name: quota.user.name,
            email: quota.user.email,
            year: quota.year,
            quotaLimit: quota.quotaLimit,
            quotaUsed: quota.quotaUsed,
            quotaRemaining: quota.quotaLimit - quota.quotaUsed
        }));

        res.status(200).json({
            message: "Yearly usage report fetched successfully",
            year,
            totalActiveQuotaDeductions,
            users
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch usage report", error: error.message });
    }
};

module.exports = {
    getAllUsers,
    getAllRequests,
    assignQuota,
    approveRequest,
    rejectRequest,
    cancelRequest,
    getUsageReport
};
