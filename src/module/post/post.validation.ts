import { z } from "zod";

const content = z.string().trim().min(1, "Content is required").max(5000);
const images = z.array(z.string().trim()).max(10);

export const createPostSchema = z.object({ content, images: images.optional() });

export const updatePostSchema = z
    .object({ content, images })
    .partial()
    .refine((d) => Object.keys(d).length > 0, { message: "Send at least one field to update" });
