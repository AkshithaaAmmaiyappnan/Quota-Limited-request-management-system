
const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Request = require("../models/Request");
const Quota = require("../models/Quota");
const adminService = require("../services/adminService");

const createSession = () => ({
    withTransaction: async (callback) => callback(),
    endSession: async () => {}
});

// TEST 1: APPROVAL DOES NOT DEDUCT QUOTA AGAIN
test("ADMIN approval should not deduct quota a second time", async (t) => {
    const approvedRequest = {
        _id: "request123",
        status: "APPROVED",
        quotaDeducted: true
    };

    t.mock.method(Request, "findOneAndUpdate", async (filter, update) => {
        assert.equal(filter.status, "PENDING");
        assert.equal(filter.quotaDeducted, true);
        assert.equal(update.$set.status, "APPROVED");
        return approvedRequest;
    });

    const result = await adminService.approveRequest("507f1f77bcf86cd799439011", "admin123");

    assert.equal(result.request.status, "APPROVED");
    assert.match(result.message, /already deducted/);
});

// TEST 2: REJECTION RESTORES QUOTA
test("ADMIN rejection should restore one reserved quota", async (t) => {
    const session = createSession();

    const request = {
        status: "PENDING",
        quotaDeducted: true,
        quotaRecord: "quota123",
        save: async () => {}
    };

    const quota = {
        quotaLimit: 5,
        quotaUsed: 1
    };

    t.mock.method(mongoose, "startSession", async () => session);

    t.mock.method(Request, "findById", () => ({
        session: async () => request
    }));

    t.mock.method(Quota, "findOneAndUpdate", async (filter, update, options) => {
        assert.equal(update.$inc.quotaUsed, -1);
        assert.equal(options.session, session);
        quota.quotaUsed--;
        return quota;
    });

    const result = await adminService.rejectRequest(
        "507f1f77bcf86cd799439011",
        "admin123"
    );

    assert.equal(result.request.status, "REJECTED");
    assert.equal(result.request.quotaDeducted, false);
    assert.equal(result.quotaRemaining, 5);
});

// TEST 3: CANCELLATION RESTORES QUOTA
test("ADMIN cancellation should restore quota for an approved request", async (t) => {
    const session = createSession();

    const request = {
        status: "APPROVED",
        quotaDeducted: true,
        quotaRecord: "quota123",
        save: async () => {}
    };

    const quota = {
        year: 2026,
        quotaLimit: 5,
        quotaUsed: 1
    };

    t.mock.method(mongoose, "startSession", async () => session);

    t.mock.method(Request, "findById", () => ({
        session: async () => request
    }));

    t.mock.method(Quota, "findOneAndUpdate", async (filter, update, options) => {
        assert.equal(update.$inc.quotaUsed, -1);
        assert.equal(options.session, session);
        quota.quotaUsed--;
        return quota;
    });

    const result = await adminService.cancelRequest(
        "507f1f77bcf86cd799439011",
        "admin123"
    );

    assert.equal(result.request.status, "CANCELLED");
    assert.equal(result.request.quotaDeducted, false);
    assert.equal(result.quotaRemaining, 5);
});

// TEST 4: CANNOT APPROVE A REJECTED REQUEST
test("ADMIN cannot approve a request that is already rejected", async (t) => {
    t.mock.method(Request, "findOneAndUpdate", async () => null);
    t.mock.method(Request, "findById", async () => ({
        status: "REJECTED"
    }));

    await assert.rejects(
        adminService.approveRequest("507f1f77bcf86cd799439011", "admin123"),
        { statusCode: 409, message: "Only pending requests can be approved" }
    );
});

// TEST 5: INVALID REQUEST ID
test("ADMIN approval should reject an invalid request ID", async () => {
    await assert.rejects(
        adminService.approveRequest("invalid-id", "admin123"),
        { statusCode: 400, message: "Invalid request ID" }
    );
});
