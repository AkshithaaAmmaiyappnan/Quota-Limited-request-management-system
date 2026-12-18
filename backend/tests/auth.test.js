
const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const authService = require("../services/authService");

test("USER registration should succeed with a valid password", async (t) => {
    t.mock.method(User, "findOne", async () => null);
    t.mock.method(User, "create", async (data) => ({
        _id: "user123",
        ...data
    }));

    const result = await authService.registerUser({
        name: "Test User",
        email: "test@example.com",
        password: "user123"
    });

    assert.equal(result.user.role, "USER");
    assert.equal(result.user.email, "test@example.com");
});

test("USER registration should reject passwords shorter than 6 characters", async () => {
    await assert.rejects(
        authService.registerUser({
            name: "Test User",
            email: "test@example.com",
            password: "12345"
        }),
        { message: "Password must contain at least 6 characters" }
    );
});

test("ADMIN registration should reject passwords shorter than 12 characters", async () => {
    await assert.rejects(
        authService.registerAdmin({
            name: "Test Admin",
            email: "admin@example.com",
            password: "admin123"
        }),
        { message: "Password must contain at least 12 characters" }
    );
});

test("ADMIN registration should succeed with a 12-character password", async (t) => {
    t.mock.method(User, "findOne", async () => null);
    t.mock.method(User, "create", async (data) => ({
        _id: "admin123",
        ...data
    }));

    const result = await authService.registerAdmin({
        name: "Test Admin",
        email: "admin@example.com",
        password: "admin12345678"
    });

    assert.equal(result.user.role, "ADMIN");
});

test("Registration should reject duplicate email addresses", async (t) => {
    t.mock.method(User, "findOne", async () => ({
        email: "test@example.com"
    }));

    await assert.rejects(
        authService.registerUser({
            name: "Test User",
            email: "test@example.com",
            password: "user123"
        }),
        { message: "Email already registered" }
    );
});

test("Login should reject invalid credentials", async (t) => {
    t.mock.method(User, "findOne", async () => null);

    await assert.rejects(
        authService.loginUser({
            email: "wrong@example.com",
            password: "wrong123"
        }),
        { message: "Invalid email or password" }
    );
});
