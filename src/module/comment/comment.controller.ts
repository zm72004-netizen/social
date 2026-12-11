import { Router } from "express";
import { authenticate } from "../../common/middleware/auth.middleware";
import { validate } from "../../common/middleware/validation.middleware";
import { asyncHandler } from "../../common/utilities/async-handler";
import { idParams } from "../../common/validation/common.validation";
import { commentService } from "./comment.service";
import { commentBodySchema, postIdParams } from "./comment.validation";

const router = Router();
router.use(authenticate);

router.post("/post/:postId", validate({ params: postIdParams, body: commentBodySchema }), asyncHandler(commentService.createComment));
router.get("/post/:postId", validate({ params: postIdParams }), asyncHandler(commentService.getPostComments));
router.get("/:id", validate({ params: idParams }), asyncHandler(commentService.getComment));
router.patch("/:id", validate({ params: idParams, body: commentBodySchema }), asyncHandler(commentService.updateComment));
router.delete("/:id", validate({ params: idParams }), asyncHandler(commentService.deleteComment));

export default router;
