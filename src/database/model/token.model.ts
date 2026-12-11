import mongoose from "mongoose";

// stores every valid refresh token (by jti). Deleting a row = revoking the token.
const tokenSchema = new mongoose.Schema({
    jti: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true },
    expiresAt: { type: Date, required: true },
});

// MongoDB removes expired tokens automatically
tokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const tokenModel = mongoose.model("token", tokenSchema);
