const mongoose = require("mongoose");
const Request = require("../models/Request");
const Quota = require("../models/Quota");
const getCurrentYear = require("../utils/getCurrentYear");

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// SUBMIT REQUEST AND DEDUCT QUOTA
const createRequest = async (userId, requestData) => {
    const { title, description } = requestData || {};

    if (typeof title !== "string" || !title.trim() ||
        typeof description !== "string" || !description.trim()) {
        throw createError("Title and description are required", 400);
    }

    const year = getCurrentYear();
    const session = await mongoose.startSession();

    try {
        let result;

        await session.withTransaction(async () => {
            const quota = await Quota.findOneAndUpdate(
                {
                    user: userId,
                    year,
                    $expr: { $lt: ["$quotaUsed", "$quotaLimit"] }
                },
                { $inc: { quotaUsed: 1 } },
                { new: true, session }
            );

            if (!quota) {
                throw createError("User has no remaining quota for this year", 403);
            }

            const [request] = await Request.create([{
                user: userId,
                title: title.trim(),
                description: description.trim(),
                status: "PENDING",
                quotaYear: year,
                quotaRecord: quota._id,
                quotaDeducted: true
            }], { session });

            result = {
                request,
                quotaRemaining: quota.quotaLimit - quota.quotaUsed
            };
        });

        return {
            message: "Request submitted successfully. Quota deducted successfully. Waiting for ADMIN approval.",
            ...result
        };
    } finally {
        await session.endSession();
    }
};

// VIEW MY REQUESTS
const getMyRequests = async (userId) => {
    const requests = await Request.find({ user: userId }).sort({ createdAt: -1 });

    return {
        message: "Your requests fetched successfully",
        requests
    };
};

// VIEW MY YEARLY QUOTA
const getMyQuota = async (userId) => {
    const year = getCurrentYear();
    const quota = await Quota.findOne({ user: userId, year });

    return {
        year,
        quotaLimit: quota?.quotaLimit || 0,
        quotaUsed: quota?.quotaUsed || 0,
        quotaRemaining: quota ? quota.quotaLimit - quota.quotaUsed : 0
    };
};

module.exports = {
    createRequest,
    getMyRequests,
    getMyQuota
};