import mongoose from "mongoose";
import { notificationTypeEnum } from "../../common/Enums/notification.enum";

// notification_id  -> the document _id
// created_at       -> timestamps.createdAt
const notificationSchema = new mongoose.Schema(
    {
        recipient_id: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true },
        sender_id: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true },
        type: { type: String, enum: Object.values(notificationTypeEnum), required: true },
        target_id: { type: mongoose.Schema.Types.ObjectId, required: true },
        is_read: { type: Boolean, default: false },
    },
    { timestamps: { createdAt: "created_at", updatedAt: false }, strict: true }
);

export const notificationModel = mongoose.model("notification", notificationSchema);
