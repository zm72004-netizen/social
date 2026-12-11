import { Request, Response } from "express";
import { Types } from "mongoose";
import { notificationTypeEnum } from "../../common/Enums/notification.enum";
import { providerEnum } from "../../common/Enums/index.enum";
import { userModel } from "../../database/model/model.schema";
import { tokenModel } from "../../database/model/token.model";
import { badRequest, conflict, notFound } from "../../common/utilities/errors";
import { compare, hash } from "../../common/utilities/hash";
import { getPagination } from "../../common/utilities/pagination";
import { response } from "../../common/utilities/response";
import { publicUser, sanitizeUser } from "../../common/utilities/sanitize";
import { notificationService } from "../notification/notification.service";

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LIST_FIELDS = "name profileImage isPrivate";

class UserService {
    // GET /user/profile
    getMyProfile = async (req: Request, res: Response) => {
        return response({ res, message: "My profile", status: 200, data: sanitizeUser(req.user!) });
    };

    // GET /user/:id   (private accounts only show basic info to non-followers)
    getProfile = async (req: Request, res: Response) => {
        const me = req.user!;
        const user = await userModel.findById(req.params.id);
        if (!user || !user.isVerified) throw notFound("User not found");

        const isSelf = user._id.equals(me._id);
        const isFollower = user.followers.some((f) => f.equals(me._id));

        if (isSelf || !user.isPrivate || isFollower) {
            const { email, phoneNumber, ...profile } = sanitizeUser(user);
            return response({
                res,
                message: "User profile",
                status: 200,
                data: { ...profile, isFollowing: isFollower },
            });
        }

        return response({ res, message: "This account is private", status: 200, data: { ...publicUser(user), isFollowing: false } });
    };

    // PATCH /user/profile
    updateProfile = async (req: Request, res: Response) => {
        const updated = await userModel.findByIdAndUpdate(req.user!._id, req.body, {
            new: true,
            runValidators: true,
        });
        return response({ res, message: "Profile updated", status: 200, data: sanitizeUser(updated!) });
    };

    // PATCH /user/change-password
    changePassword = async (req: Request, res: Response) => {
        const me = req.user!;
        const { oldPassword, newPassword } = req.body;

        if (me.provider !== providerEnum.system) throw badRequest("Google accounts have no password");
        if (!(await compare(oldPassword, me.password as string))) throw badRequest("Old password is incorrect");

        me.password = await hash(newPassword);
        me.changeCredentialsTime = new Date();
        await me.save();
        await tokenModel.deleteMany({ userId: me._id });

        return response({ res, message: "Password changed, please login again", status: 200, data: null });
    };

    // PATCH /user/privacy   { isPrivate: true | false }
    updatePrivacy = async (req: Request, res: Response) => {
        const me = req.user!;
        me.isPrivate = req.body.isPrivate;
        await me.save();
        return response({
            res,
            message: `Your profile is now ${me.isPrivate ? "private" : "public"}`,
            status: 200,
            data: { isPrivate: me.isPrivate },
        });
    };

    // POST /user/:id/follow
    follow = async (req: Request, res: Response) => {
        const me = req.user!;
        const target = await userModel.findById(req.params.id);
        if (!target || !target.isVerified) throw notFound("User not found");
        if (target._id.equals(me._id)) throw badRequest("You can't follow yourself");
        if (me.following.some((f) => f.equals(target._id))) throw conflict("You already follow this user");

        await Promise.all([
            userModel.updateOne({ _id: me._id }, { $addToSet: { following: target._id } }),
            userModel.updateOne({ _id: target._id }, { $addToSet: { followers: me._id } }),
        ]);

        await notificationService.notify({
            recipient: target._id,
            sender: me._id,
            type: notificationTypeEnum.follow,
            target: me._id,
        });

        return response({ res, message: "Followed successfully", status: 200, data: null });
    };

    // DELETE /user/:id/follow
    unfollow = async (req: Request, res: Response) => {
        const me = req.user!;
        const target = await userModel.findById(req.params.id);
        if (!target) throw notFound("User not found");
        if (!me.following.some((f) => f.equals(target._id))) throw badRequest("You don't follow this user");

        await Promise.all([
            userModel.updateOne({ _id: me._id }, { $pull: { following: target._id } }),
            userModel.updateOne({ _id: target._id }, { $pull: { followers: me._id } }),
        ]);

        return response({ res, message: "Unfollowed successfully", status: 200, data: null });
    };

    // GET /user/:id/followers   and   GET /user/:id/following
    getFollowers = async (req: Request, res: Response) => this.listConnections(req, res, "followers");
    getFollowing = async (req: Request, res: Response) => this.listConnections(req, res, "following");

    private listConnections = async (req: Request, res: Response, field: "followers" | "following") => {
        const me = req.user!;
        const user = await userModel.findById(req.params.id).populate(field, LIST_FIELDS);
        if (!user) throw notFound("User not found");

        const isSelf = user._id.equals(me._id);
        const isFollower = user.followers.some((f: any) => (f._id ?? f).equals(me._id));
        if (user.isPrivate && !isSelf && !isFollower) throw badRequest("This account is private");

        return response({ res, message: field, status: 200, data: user[field] });
    };

    // GET /user/search?q=ahmed&page=1&limit=10
    search = async (req: Request, res: Response) => {
        const me = req.user!;
        const { page, limit, skip } = getPagination(req);
        const filter = {
            _id: { $ne: me._id },
            isVerified: true,
            name: { $regex: escapeRegex(String(req.query.q)), $options: "i" },
        };

        const [users, total] = await Promise.all([
            userModel.find(filter).select(LIST_FIELDS).skip(skip).limit(limit),
            userModel.countDocuments(filter),
        ]);

        return response({ res, message: "Search results", status: 200, data: { users, page, limit, total } });
    };

    // GET /user/suggestions   (friends of friends first, then newest users)
    suggestions = async (req: Request, res: Response) => {
        const me = req.user!;
        const limit = getPagination(req).limit;
        const excluded: Types.ObjectId[] = [me._id, ...me.following];
        const isExcluded = (id: Types.ObjectId) => excluded.some((e) => e.equals(id));

        const friends = await userModel.find({ _id: { $in: me.following } }).select("following");
        const counts = new Map<string, number>();
        for (const friend of friends) {
            for (const id of friend.following) {
                if (isExcluded(id)) continue;
                counts.set(id.toString(), (counts.get(id.toString()) ?? 0) + 1);
            }
        }

        const topIds = [...counts.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, limit)
            .map(([id]) => id);

        const suggested = await userModel.find({ _id: { $in: topIds }, isVerified: true }).select(LIST_FIELDS);

        if (suggested.length < limit) {
            const more = await userModel
                .find({ isVerified: true, _id: { $nin: [...excluded, ...suggested.map((u) => u._id)] } })
                .sort({ createdAt: -1 })
                .limit(limit - suggested.length)
                .select(LIST_FIELDS);
            suggested.push(...more);
        }

        return response({ res, message: "Suggested users", status: 200, data: suggested });
    };
}

export const userService = new UserService();
