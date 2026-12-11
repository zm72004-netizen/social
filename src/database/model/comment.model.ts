import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
    {
        post: { type: mongoose.Schema.Types.ObjectId, ref: "post", required: true, index: true },
        author: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
        content: { type: String, required: true, trim: true, maxlength: 2000 },
    },
    { timestamps: true, strict: true }
);

export const commentModel = mongoose.model("comment", commentSchema);
