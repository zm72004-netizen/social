import { Request, Response } from "express";
import { notificationTypeEnum } from "../../common/Enums/notification.enum";
import { commentModel } from "../../database/model/comment.model";
import { notificationModel } from "../../database/model/notification.model";
import { postModel } from "../../database/model/post.model";
import { canViewContentOf } from "../../common/utilities/access";
import { forbidden, notFound } from "../../common/utilities/errors";
import { getPagination } from "../../common/utilities/pagination";
import { response } from "../../common/utilities/response";

class PostService {
    // POST /post
    createPost = async (req: Request, res: Response) => {
        const me = req.user!;
        const post = await postModel.create({ author: me._id, content: req.body.content, images: req.body.images });

        // tell my followers (type = post)
        if (me.followers.length) {
            await notificationModel.insertMany(
                me.followers.map((follower) => ({
                    recipient_id: follower,
                    sender_id: me._id,
                    type: notificationTypeEnum.post,
                    target_id: post._id,
                }))
            );
        }

        return response({ res, message: "Post created", status: 201, data: post });
    };

    // GET /post   -> all posts created by the logged-in user
    getMyPosts = async (req: Request, res: Response) => {
        const { page, limit, skip } = getPagination(req);
        const filter = { author: req.user!._id };

        const [posts, total] = await Promise.all([
            postModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
            postModel.countDocuments(filter),
        ]);

        return response({ res, message: "My posts", status: 200, data: { posts, page, limit, total } });
    };

    // GET /post/feed   -> my posts + posts of people I follow
    getFeed = async (req: Request, res: Response) => {
        const me = req.user!;
        const { page, limit, skip } = getPagination(req);
        const filter = { author: { $in: [me._id, ...me.following] } };

        const [posts, total] = await Promise.all([
            postModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("author", "name profileImage"),
            postModel.countDocuments(filter),
        ]);

        return response({ res, message: "Feed", status: 200, data: { posts, page, limit, total } });
    };

    // GET /post/:id
    getPost = async (req: Request, res: Response) => {
        const post = await postModel.findById(req.params.id);
        if (!post) throw notFound("Post not found");
        if (!(await canViewContentOf(req.user!, post.author))) throw forbidden("This account is private");

        await post.populate("author", "name profileImage");
        return response({ res, message: "Post", status: 200, data: post });
    };

    // PATCH /post/:id   (owner only)
    updatePost = async (req: Request, res: Response) => {
        const post = await postModel.findById(req.params.id);
        if (!post) throw notFound("Post not found");
        if (!post.author.equals(req.user!._id)) throw forbidden("Only the post owner can update this post");

        if (req.body.content !== undefined) post.content = req.body.content;
        if (req.body.images !== undefined) post.images = req.body.images;
        await post.save();

        return response({ res, message: "Post updated", status: 200, data: post });
    };

    // DELETE /post/:id   (owner only, also removes its comments)
    deletePost = async (req: Request, res: Response) => {
        const post = await postModel.findById(req.params.id);
        if (!post) throw notFound("Post not found");
        if (!post.author.equals(req.user!._id)) throw forbidden("Only the post owner can delete this post");

        await Promise.all([commentModel.deleteMany({ post: post._id }), post.deleteOne()]);
        return response({ res, message: "Post deleted", status: 200, data: null });
    };
}

export const postService = new PostService();
