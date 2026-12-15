const requestService = require("../services/requestService");

// SUBMIT A REQUEST
const createRequest = async (req, res) => {
    try {
        const result = await requestService.createRequest(req.user._id, req.body);
        res.status(201).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Request submission failed"
        });
    }
};

// VIEW MY REQUESTS
const getMyRequests = async (req, res) => {
    try {
        const result = await requestService.getMyRequests(req.user._id);
        res.status(200).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to fetch requests"
        });
    }
};

// VIEW MY YEARLY QUOTA
const getMyQuota = async (req, res) => {
    try {
        const result = await requestService.getMyQuota(req.user._id);
        res.status(200).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to fetch quota"
        });
    }
};

module.exports = { createRequest, getMyRequests, getMyQuota };