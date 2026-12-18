const mongoose = require("mongoose");
const User = require("../models/User");
const Request = require("../models/Request");
const Quota = require("../models/Quota");
const getCurrentYear = require("../utils/getCurrentYear");

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// VIEW ALL USERS
const getAllUsers = async () => {
    const users = await User.find({ role: "USER" }).select("-password");
    return { message: "Users fetched successfully", users };
};

// VIEW ALL REQUESTS
const getAllRequests = async () => {
    const requests = await Request.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 });

    return { message: "All requests fetched successfully", requests };
};

// ASSIGN YEARLY QUOTA
const assignQuota = async (userId, quotaLimit) => {
    let session;

    try {
        if (!userId || quotaLimit === undefined) {
            throw createError("User ID and quota limit are required", 400);
        }

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            throw createError("Invalid user ID", 400);
        }

        const limit = Number(quotaLimit);

        if (!Number.isSafeInteger(limit) || limit < 0) {
            throw createError("Quota must be a non-negative whole number", 400);
        }

        const user = await User.findOne({ _id: userId, role: "USER" });

        if (!user) {
            throw createError("User not found", 404);
        }

        session = await mongoose.startSession();
        const year = getCurrentYear();
        let updatedQuota;

        await session.withTransaction(async () => {
            const existingQuota = await Quota.findOne({
                user: userId,
                year
            }).session(session);

            if (existingQuota && limit < existingQuota.quotaUsed) {
                throw createError("Quota cannot be less than quota already used", 400);
            }

            updatedQuota = await Quota.findOneAndUpdate(
                { user: userId, year },
                {
                    $set: { quotaLimit: limit },
                    $setOnInsert: { quotaUsed: 0 }
                },
                { new: true, upsert: true, runValidators: true, session }
            );
        });

        return {
            message: "Yearly quota assigned successfully",
            quota: {
                user: user.name,
                year: updatedQuota.year,
                quotaLimit: updatedQuota.quotaLimit,
                quotaUsed: updatedQuota.quotaUsed,
                quotaRemaining: updatedQuota.quotaLimit - updatedQuota.quotaUsed
            }
        };
    } finally {
        if (session) await session.endSession();
    }
};

// APPROVE A REQUEST
const approveRequest = async (requestId, adminId) => {
       if (!mongoose.Types.ObjectId.isValid(requestId)) {
        throw createError("Invalid request ID", 400);
    }

    const request = await Request.findOneAndUpdate(
        {
            _id: requestId,
            status: "PENDING",
            quotaDeducted: true,
            quotaRecord: { $ne: null }
        },
        {
            $set: {
                status: "APPROVED",
                approvedBy: adminId,
                approvedAt: new Date()
            }
        },
        { new: true }
    );

    if (!request) {
        const existing = await Request.findById(requestId);

        if (!existing) {
            throw createError("Request not found", 404);
        }

        if (existing.status !== "PENDING") {
            throw createError("Only pending requests can be approved", 409);
        }

        throw createError("Request does not have a reserved quota", 409);
    }

    return {
        message: "Request approved successfully. Quota was already deducted during submission.",
        request
    };
};

// REJECT A REQUEST AND RESTORE QUOTA
const rejectRequest = async (requestId, adminId) => {
    let session;

    try {
        if (!mongoose.Types.ObjectId.isValid(requestId)) {
            throw createError("Invalid request ID", 400);
        }

        session = await mongoose.startSession();
        let result;

        await session.withTransaction(async () => {
            const request = await Request.findById(requestId).session(session);

            if (!request) {
                throw createError("Request not found", 404);
            }

            if (request.status !== "PENDING") {
                throw createError("Only pending requests can be rejected", 409);
            }

            let quotaRemaining = null;

            if (request.quotaDeducted && !request.quotaRecord) {
                throw createError("Original quota record is missing", 409);
            }

            if (request.quotaDeducted && request.quotaRecord) {
                const quota = await Quota.findOneAndUpdate(
                    {
                        _id: request.quotaRecord,
                        quotaUsed: { $gt: 0 }
                    },
                    { $inc: { quotaUsed: -1 } },
                    { new: true, session }
                );

                if (!quota) {
                    throw createError("Original quota could not be restored", 409);
                }

                quotaRemaining = quota.quotaLimit - quota.quotaUsed;
                request.quotaDeducted = false;
            }

            request.status = "REJECTED";
            request.rejectedBy = adminId;
            request.rejectedAt = new Date();

            await request.save({ session });

            result = { request, quotaRemaining };
        });

        return {
            message: "Request rejected successfully. Reserved quota restored.",
            ...result
        };
    } finally {
        if (session) await session.endSession();
    }
};

// CANCEL AN APPROVED REQUEST AND RESTORE QUOTA
const cancelRequest = async (requestId, adminId) => {
    let session;

    try {
        if (!mongoose.Types.ObjectId.isValid(requestId)) {
            throw createError("Invalid request ID", 400);
        }

        session = await mongoose.startSession();
        let result;

        await session.withTransaction(async () => {
            const request = await Request.findById(requestId).session(session);

            if (!request) {
                throw createError("Request not found", 404);
            }

            if (request.status !== "APPROVED" ||
                !request.quotaDeducted ||
                !request.quotaRecord) {
                throw createError(
                    "Only approved requests with deducted quota can be cancelled",
                    409
                );
            }

            const quota = await Quota.findOneAndUpdate(
                {
                    _id: request.quotaRecord,
                    quotaUsed: { $gt: 0 }
                },
                { $inc: { quotaUsed: -1 } },
                { new: true, session }
            );

            if (!quota) {
                throw createError("Original quota record could not be restored", 409);
            }

            request.status = "CANCELLED";
            request.cancelledBy = adminId;
            request.cancelledAt = new Date();
            request.quotaDeducted = false;

            await request.save({ session });

            result = {
                request,
                restoredYear: quota.year,
                quotaRemaining: quota.quotaLimit - quota.quotaUsed
            };
        });

        return {
            message: "Request cancelled and original quota restored successfully",
            ...result
        };
    } finally {
        if (session) await session.endSession();
    }
};

// VIEW YEARLY USAGE REPORT
const getUsageReport = async (yearInput) => {
    const year = yearInput === undefined || yearInput === null || yearInput === ""
        ? getCurrentYear()
        : Number(yearInput);

    if (!Number.isSafeInteger(year) || year < 2000) {
        throw createError("Invalid year", 400);
    }

    const quotas = await Quota.find({ year })
        .populate("user", "name email");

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

    return {
        message: "Yearly usage report fetched successfully",
        year,
        totalActiveQuotaDeductions,
        users
    };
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
