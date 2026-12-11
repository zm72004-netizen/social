import { z } from "zod";
import { genderEnum } from "../../common/Enums/index.enum";

export const updateProfileSchema = z
    .object({
        name: z.string().trim().min(2).max(50),
        age: z.number().int().min(13).max(120),
        gender: z.number().refine((v) => Object.values(genderEnum).includes(v), "Invalid gender"),
        phoneNumber: z.string().trim(),
        profileImage: z.string().trim(),
        coverImage: z.array(z.string().trim()),
    })
    .partial()
    .refine((d) => Object.keys(d).length > 0, { message: "Send at least one field to update" });

export const changePasswordSchema = z.object({
    oldPassword: z.string().min(1),
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
});

export const privacySchema = z.object({ isPrivate: z.boolean() });
export const searchSchema = z.object({ q: z.string().trim().min(1, "Search text is required") });
