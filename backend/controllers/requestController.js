

const Request = require("../models/Request");
const Quota = require("../models/Quota");

// SUBMIT A REQUEST
const createRequest = async (req, res) => {
    try {
        const { title, description } = req.body;

        if (!title?.trim() || !description?.trim()) {
            return res.status(400).json({ message: "Title and description are required" });
        }

        const request = await Request.create({
            user: req.user._id,
            title: title.trim(),
            description: description.trim()
        });

        res.status(201).json({
            message: "Request submitted successfully. Waiting for ADMIN approval.",
            request
        });
    } catch (error) {
        res.status(500).json({ message: "Request submission failed", error: error.message });
    }
};

// VIEW MY REQUESTS
const getMyRequests = async (req, res) => {
    try {
        const requests = await Request.find({ user: req.user._id })
            .sort({ createdAt: -1 });

        res.status(200).json({ message: "Your requests fetched successfully", requests });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch requests", error: error.message });
    }
};

// VIEW MY YEARLY QUOTA
const getMyQuota = async (req, res) => {
    try {
        const year = new Date().getFullYear();
        const quota = await Quota.findOne({ user: req.user._id, year });

        res.status(200).json({
            year,
            quotaLimit: quota?.quotaLimit || 0,
            quotaUsed: quota?.quotaUsed || 0,
            quotaRemaining: quota ? quota.quotaLimit - quota.quotaUsed : 0
        });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch quota", error: error.message });
    }
};

module.exports = { createRequest, getMyRequests, getMyQuota };
