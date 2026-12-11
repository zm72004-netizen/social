import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
    {
        author: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true },
        content: { type: String, required: true, trim: true, maxlength: 5000 },
        images: { type: [String], default: [] },
    },
    { timestamps: true, strict: true }
);

export const postModel = mongoose.model("post", postSchema);
