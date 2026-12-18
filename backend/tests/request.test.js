
const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const Request = require("../models/Request");
const Quota = require("../models/Quota");
const requestService = require("../services/requestService");

const createSession = () => ({
    withTransaction: async (callback) => callback(),
    endSession: async () => {}
});

// TEST 1: REQUEST SUBMISSION DEDUCTS QUOTA
test("Request submission should deduct one quota and create a PENDING request", async (t) => {
    const session = createSession();

    t.mock.method(mongoose, "startSession", async () => session);

    t.mock.method(Quota, "findOneAndUpdate", async (filter, update, options) => {
        assert.equal(update.$inc.quotaUsed, 1);
        assert.equal(options.session, session);

        return {
            _id: "quota123",
            quotaLimit: 5,
            quotaUsed: 1
        };
    });

    t.mock.method(Request, "create", async (data, options) => {
        assert.equal(data[0].status, "PENDING");
        assert.equal(data[0].quotaDeducted, true);
        assert.equal(data[0].quotaRecord, "quota123");
        assert.equal(options.session, session);

        return [{ ...data[0], _id: "request123" }];
    });

    const result = await requestService.createRequest("user123", {
        title: "Laptop",
        description: "Request for a new laptop"
    });

    assert.equal(result.request.status, "PENDING");
    assert.equal(result.quotaRemaining, 4);
    assert.match(result.message, /Quota deducted successfully/);
});

// TEST 2: EXHAUSTED QUOTA
test("Request submission should fail when quota is exhausted", async (t) => {
    const session = createSession();

    t.mock.method(mongoose, "startSession", async () => session);
    t.mock.method(Quota, "findOneAndUpdate", async () => null);

    t.mock.method(Request, "create", async () => {
        throw new Error("Request should not be created");
    });

    await assert.rejects(
        requestService.createRequest("user123", {
            title: "Laptop",
            description: "Request for a laptop"
        }),
        (error) => {
            assert.equal(error.statusCode, 403);
            assert.equal(error.message, "User has no remaining quota for this year");
            return true;
        }
    );
});

// TEST 3: INVALID REQUEST DATA
test("Request submission should reject missing title or description", async () => {
    await assert.rejects(
        requestService.createRequest("user123", {
            title: "",
            description: "Some description"
        }),
        { statusCode: 400 }
    );
});
