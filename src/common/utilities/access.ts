import { Types } from "mongoose";
import { UserDocument, userModel } from "../../database/model/model.schema";

// Can `viewer` see posts / comments of `authorId`?  (public profile, owner, or follower)
export const canViewContentOf = async (viewer: UserDocument, authorId: Types.ObjectId): Promise<boolean> => {
    if (viewer._id.equals(authorId)) return true;
    const author = await userModel.findById(authorId).select("isPrivate followers");
    if (!author) return false;
    if (!author.isPrivate) return true;
    return author.followers.some((f) => f.equals(viewer._id));
};
