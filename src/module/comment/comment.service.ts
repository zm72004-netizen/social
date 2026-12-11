import { Request, Response } from "express";
import { notificationTypeEnum } from "../../common/Enums/notification.enum";
import { commentModel } from "../../database/model/comment.model";
import { postModel } from "../../database/model/post.model";
import { canViewContentOf } from "../../common/utilities/access";
import { forbidden, notFound } from "../../common/utilities/errors";
import { getPagination } from "../../common/utilities/pagination";
import { response } from "../../common/utilities/response";
import { notificationService } from "../notification/notification.service";

class CommentService {
    private findPostOrFail = async (req: Request, postId: string) => {
        const post = await postModel.findById(postId);
        if (!post) throw notFound("Post not found");
        if (!(await canViewContentOf(req.user!, post.author))) throw forbidden("This account is private");
        return post;
    };

    // POST /comment/post/:postId
    createComment = async (req: Request, res: Response) => {
        const me = req.user!;
        const post = await this.findPostOrFail(req, String(req.params.postId));

        const comment = await commentModel.create({ post: post._id, author: me._id, content: req.body.content });

        await notificationService.notify({
            recipient: post.author,
            sender: me._id,
            type: notificationTypeEnum.comment,
            target: comment._id,
        });

        return response({ res, message: "Comment added", status: 201, data: comment });
    };

    // GET /comment/post/:postId
    getPostComments = async (req: Request, res: Response) => {
        const post = await this.findPostOrFail(req, String(req.params.postId));
        const { page, limit, skip } = getPagination(req);

        const [comments, total] = await Promise.all([
            commentModel.find({ post: post._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("author", "name profileImage"),
            commentModel.countDocuments({ post: post._id }),
        ]);

        return response({ res, message: "Comments", status: 200, data: { comments, page, limit, total } });
    };

    // GET /comment/:id
    getComment = async (req: Request, res: Response) => {
        const comment = await commentModel.findById(req.params.id);
        if (!comment) throw notFound("Comment not found");
        await this.findPostOrFail(req, comment.post.toString());

        await comment.populate("author", "name profileImage");
        return response({ res, message: "Comment", status: 200, data: comment });
    };

    // PATCH /comment/:id   (comment owner only)
    updateComment = async (req: Request, res: Response) => {
        const comment = await commentModel.findById(req.params.id);
        if (!comment) throw notFound("Comment not found");
        if (!comment.author.equals(req.user!._id)) throw forbidden("Only the comment owner can update this comment");

        comment.content = req.body.content;
        await comment.save();
        return response({ res, message: "Comment updated", status: 200, data: comment });
    };

    // DELETE /comment/:id   (comment owner OR post owner)
    deleteComment = async (req: Request, res: Response) => {
        const me = req.user!;
        const comment = await commentModel.findById(req.params.id);
        if (!comment) throw notFound("Comment not found");

        const post = await postModel.findById(comment.post);
        const isCommentOwner = comment.author.equals(me._id);
        const isPostOwner = !!post && post.author.equals(me._id);
        if (!isCommentOwner && !isPostOwner) throw forbidden("Only the comment owner or the post owner can delete this comment");

        await comment.deleteOne();
        return response({ res, message: "Comment deleted", status: 200, data: null });
    };
}

export const commentService = new CommentService();
