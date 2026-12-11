import { Router } from "express";
import { authenticate } from "../../common/middleware/auth.middleware";
import { validate } from "../../common/middleware/validation.middleware";
import { asyncHandler } from "../../common/utilities/async-handler";
import { idParams } from "../../common/validation/common.validation";
import { postService } from "./post.service";
import { createPostSchema, updatePostSchema } from "./post.validation";

const router = Router();
router.use(authenticate);

router.post("/", validate({ body: createPostSchema }), asyncHandler(postService.createPost));
router.get("/", asyncHandler(postService.getMyPosts));
router.get("/feed", asyncHandler(postService.getFeed)); // must be before "/:id"
router.get("/:id", validate({ params: idParams }), asyncHandler(postService.getPost));
router.patch("/:id", validate({ params: idParams, body: updatePostSchema }), asyncHandler(postService.updatePost));
router.delete("/:id", validate({ params: idParams }), asyncHandler(postService.deletePost));

export default router;
