const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const createError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

// VALIDATE REGISTRATION DATA
const validateRegistration = (userData, role) => {
    const { name, email, password } = userData || {};

    if (typeof name !== "string" || !name.trim() ||
        typeof email !== "string" || !email.trim() ||
        typeof password !== "string" || !password) {
        throw createError("All fields are required", 400);
    }

    const minimumLength = role === "ADMIN" ? 12 : 6;

    if (password.length < minimumLength) {
        throw createError(`Password must contain at least ${minimumLength} characters`, 400);
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        throw createError("Password cannot exceed 72 bytes", 400);
    }

    return {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password
    };
};

// CREATE USER OR ADMIN ACCOUNT
const createAccount = async (userData, role) => {
    const { name, email, password } = validateRegistration(userData, role);

    const existingUser = await User.findOne({ email });

    if (existingUser) {
        throw createError("Email already registered", 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    try {
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role
        });

        return {
            message: `${role} registration successful`,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        };
    } catch (err) {
        if (err.code === 11000) {
            throw createError("Email already registered", 409);
        }
        throw err;
    }
};

// USER REGISTRATION
const registerUser = async (userData) => {
    return createAccount(userData, "USER");
};

// ADMIN REGISTRATION
const registerAdmin = async (userData) =>{
    return createAccount(userData, "ADMIN");
};

// USER AND ADMIN LOGIN
const loginUser = async (userData) => {
    const { email, password } = userData || {};

    if (typeof email !== "string" || !email.trim() ||
        typeof password !== "string" || !password) {
        throw createError("Email and password are required", 400);
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
        throw createError("Invalid email or password", 401);
    }

    const user = await User.findOne({
        email: email.toLowerCase().trim()
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
        throw createError("Invalid email or password", 401);
    }

    if (!process.env.JWT_SECRET) {
        throw createError("JWT_SECRET is not configured", 500);
    }

    const token = jwt.sign(
        {
            id: user._id,
            role: user.role,
            tokenVersion: user.tokenVersion
        },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );

    return {
        message: "Login successful",
        token,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    };
};

// LOGOUT AND REVOKE TOKEN
const logoutUser = async (userId) => {
    const user = await User.findByIdAndUpdate(
        userId,
        { $inc: { tokenVersion: 1 } },
        { new: true }
    );

    if (!user) {
        throw createError("User account not found", 404);
    }

    return {
        message: "Logged out successfully. Token revoked."
    };
};

module.exports = {
    registerUser,
    registerAdmin,
    loginUser,
    logoutUser
};
