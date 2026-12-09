
require("dotenv").config();

const connectDB = require("./config/db");
const User = require("./models/User");
const bcrypt = require("bcryptjs");

const createAdmin = async () => {
    try {
        const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

        if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
            throw new Error("Admin environment variables are missing");
        }

        if (ADMIN_PASSWORD.length < 12) {
            throw new Error("Admin password must contain at least 12 characters");
        }

        await connectDB();

        const email = ADMIN_EMAIL.toLowerCase().trim();

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            if (existingUser.role === "ADMIN") {
                console.log("Admin account already exists.");
                return;
            }

            throw new Error("This email already belongs to a non-admin user");
        }

        const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);

        await User.create({
            name: ADMIN_NAME,
            email,
            password: hashedPassword,
            role: "ADMIN"
        });

        console.log("Admin account created successfully!");

    } catch (error) {
        console.error("Admin setup failed:", error.message);
        process.exitCode = 1;
    } finally {
        const mongoose = require("mongoose");
        await mongoose.disconnect();
    }
};

createAdmin();
