
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// USER REGISTRATION
const registerUser = async (userData) => {
    const { name, email, password } = userData;

    if (!name || !email || !password) {
        const error = new Error("All fields are required");
        error.statusCode = 400;
        throw error;
    }

    if (password.length < 6) {
        const error = new Error("Password must contain at least 6 characters");
        error.statusCode = 400;
        throw error;
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });

    if (existingUser) {
        const error = new Error("Email already registered");
        error.statusCode = 409;
        throw error;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
        name,
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        role: "USER"
    });

    return {
        message: "Registration successful",
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    };
};

// USER LOGIN
const loginUser = async (userData) => {
    const { email, password } = userData;

    if (!email || !password) {
        const error = new Error("Email and password are required");
        error.statusCode = 400;
        throw error;
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user || !(await bcrypt.compare(password, user.password))) {
        const error = new Error("Invalid email or password");
        error.statusCode = 401;
        throw error;
    }

    const token = jwt.sign(
        { id: user._id, role: user.role, tokenVersion: user.tokenVersion },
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

// USER LOGOUT AND TOKEN REVOCATION
const logoutUser = async (userId) => {
    await User.findByIdAndUpdate(userId, {
        $inc: { tokenVersion: 1 }
    });

    return {
        message: "Logged out successfully. Token revoked."
    };
};

module.exports = { registerUser, loginUser, logoutUser };
