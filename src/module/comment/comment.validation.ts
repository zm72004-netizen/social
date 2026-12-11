import { z } from "zod";
import { objectId } from "../../common/validation/common.validation";

export const commentBodySchema = z.object({
    content: z.string().trim().min(1, "Content is required").max(2000),
});

export const postIdParams = z.object({ postId: objectId });
