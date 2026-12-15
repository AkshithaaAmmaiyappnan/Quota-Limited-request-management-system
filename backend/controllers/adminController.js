const adminService = require("../services/adminService");

// VIEW ALL USERS
const getAllUsers = async (req, res) => {
    try {
        const result = await adminService.getAllUsers();
        res.status(200).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to fetch users"
        });
    }
};

// VIEW ALL REQUESTS
const getAllRequests = async (req, res) => {
    try {
        const result = await adminService.getAllRequests();
        res.status(200).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to fetch requests"
        });
    }
};

// ASSIGN YEARLY QUOTA
const assignQuota = async (req, res) => {
    try {
        const { userId, quotaLimit } = req.body;
        const result = await adminService.assignQuota(userId, quotaLimit);
        res.status(200).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to assign quota"
        });
    }
};

// APPROVE A REQUEST
const approveRequest = async (req, res) => {
    try {
        const result = await adminService.approveRequest(req.params.requestId, req.user._id);
        res.status(200).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to approve request"
        });
    }
};

// REJECT A REQUEST
const rejectRequest = async (req, res) => {
    try {
        const result = await adminService.rejectRequest(req.params.requestId, req.user._id);
        res.status(200).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to reject request"
        });
    }
};

// CANCEL AN APPROVED REQUEST
const cancelRequest = async (req, res) => {
    try {
        const result = await adminService.cancelRequest(req.params.requestId, req.user._id);
        res.status(200).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to cancel request"
        });
    }
};

// VIEW YEARLY USAGE REPORT
const getUsageReport = async (req, res) => {
    try {
        const result = await adminService.getUsageReport(req.query.year);
        res.status(200).json(result);
    } catch (error) {
        res.status(error.statusCode || 500).json({
            message: error.message || "Failed to fetch usage report"
        });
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