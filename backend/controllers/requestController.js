
const User = require("../models/User");
const Request = require("../models/Request");

// SUBMIT A REQUEST
const createRequest = async (req, res) => {
    let quotaReserved = false;

    try {
        const { title, description } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                message: "Title and description are required"
            });
        }

        // Atomically reserve one quota unit
        const user = await User.findOneAndUpdate(
            {
                _id: req.user._id,
                $expr: {
                    $lt: ["$quotaUsed", "$quotaLimit"]
                }
            },
            {
                $inc: { quotaUsed: 1 }
            },
            {
                new: true
            }
        );

        if (!user) {
            return res.status(403).json({
                message: "Quota exhausted. You cannot submit more requests."
            });
        }

        quotaReserved = true;

        const request = await Request.create({
            user: user._id,
            title,
            description
        });

        res.status(201).json({
            message: "Request submitted successfully",
            request,
            quotaRemaining: user.quotaLimit - user.quotaUsed
        });

    } catch (error) {

        // Restore quota if saving the request fails
        if (quotaReserved) {
            await User.updateOne(
                { _id: req.user._id },
                { $inc: { quotaUsed: -1 } }
            );
        }

        res.status(500).json({
            message: "Request submission failed",
            error: error.message
        });
    }
};


// VIEW MY REQUESTS
const getMyRequests = async (req, res) => {
    try {
        const requests = await Request.find({
            user: req.user._id
        }).sort({ createdAt: -1 });

        res.status(200).json({
            message: "Your requests fetched successfully",
            requests
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch requests",
            error: error.message
        });
    }
};


// VIEW MY QUOTA
const getMyQuota = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        res.status(200).json({
            quotaLimit: user.quotaLimit,
            quotaUsed: user.quotaUsed,
            quotaRemaining: user.quotaLimit - user.quotaUsed
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch quota",
            error: error.message
        });
    }
};


module.exports = {
    createRequest,
    getMyRequests,
    getMyQuota
};
