import { Request, Response } from "express";
import { Types } from "mongoose";
import { notificationTypeEnum } from "../../common/Enums/notification.enum";
import { notificationModel } from "../../database/model/notification.model";
import { notFound } from "../../common/utilities/errors";
import { getPagination } from "../../common/utilities/pagination";
import { response } from "../../common/utilities/response";

class NotificationService {
    // used by the other modules (follow, comment, post)
    notify = async ({
        recipient,
        sender,
        type,
        target,
    }: {
        recipient: Types.ObjectId;
        sender: Types.ObjectId;
        type: notificationTypeEnum;
        target: Types.ObjectId;
    }) => {
        if (recipient.equals(sender)) return null; // never notify yourself
        return notificationModel.create({ recipient_id: recipient, sender_id: sender, type, target_id: target });
    };

    // GET /notification?unread=true&page=1&limit=10
    getMine = async (req: Request, res: Response) => {
        const me = req.user!;
        const { page, limit, skip } = getPagination(req);
        const filter: Record<string, unknown> = { recipient_id: me._id };
        if (req.query.unread === "true") filter.is_read = false;

        const [notifications, total, unread] = await Promise.all([
            notificationModel
                .find(filter)
                .sort({ created_at: -1 })
                .skip(skip)
                .limit(limit)
                .populate("sender_id", "name profileImage"),
            notificationModel.countDocuments(filter),
            notificationModel.countDocuments({ recipient_id: me._id, is_read: false }),
        ]);

        return response({
            res,
            message: "Notifications",
            status: 200,
            data: { notifications, unread, page, limit, total },
        });
    };

    // PATCH /notification/:id/read
    markAsRead = async (req: Request, res: Response) => {
        const notification = await notificationModel.findOneAndUpdate(
            { _id: req.params.id, recipient_id: req.user!._id },
            { is_read: true },
            { new: true }
        );
        if (!notification) throw notFound("Notification not found");
        return response({ res, message: "Marked as read", status: 200, data: notification });
    };

    // PATCH /notification/read-all
    markAllAsRead = async (req: Request, res: Response) => {
        const result = await notificationModel.updateMany(
            { recipient_id: req.user!._id, is_read: false },
            { is_read: true }
        );
        return response({ res, message: "All notifications marked as read", status: 200, data: { updated: result.modifiedCount } });
    };
}

export const notificationService = new NotificationService();
