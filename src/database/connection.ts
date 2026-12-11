import mongoose from "mongoose";
import { env } from "../config/env.service";

export const connectDB = async (): Promise<void> => {
    try {
        await mongoose.connect(env.dburi);
        console.log("Database connected successfully");
    } catch (error) {
        console.error("Database connection failed", error);
        process.exit(1);
    }
};
