const Request = require("../models/Request");
const Quota = require("../models/Quota");

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// SUBMIT A REQUEST
const createRequest = async (userId, requestData) => {
    const { title, description } = requestData;

    if (!title?.trim() || !description?.trim()) {
        throw createError("Title and description are required", 400);
    }

    const request = await Request.create({
        user: userId,
        title: title.trim(),
        description: description.trim()
    });

    return {
        message: "Request submitted successfully. Waiting for ADMIN approval.",
        request
    };
};

// VIEW MY REQUESTS
const getMyRequests = async (userId) => {
    const requests = await Request.find({ user: userId })
        .sort({ createdAt: -1 });

    return {
        message: "Your requests fetched successfully",
        requests
    };
};

// VIEW MY YEARLY QUOTA
const getMyQuota = async (userId) => {
    const year = new Date().getFullYear();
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