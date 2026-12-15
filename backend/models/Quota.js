
const mongoose = require("mongoose");

const quotaSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        year: {
            type: Number,
            required: true
        },

        quotaLimit: {
            type: Number,
            required: true,
            min: 0
        },

        quotaUsed: {
            type: Number,
            default: 0,
            min: 0
        }
    },
    {
        timestamps: true
    }
);

// One quota record per user per year
quotaSchema.index(
    { user: 1, year: 1 },
    { unique: true }
);

module.exports = mongoose.model("Quota", quotaSchema);

