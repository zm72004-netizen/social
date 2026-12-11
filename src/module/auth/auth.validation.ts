import { z } from "zod";
import { genderEnum } from "../../common/Enums/index.enum";

const email = z.string().trim().toLowerCase().email();
const password = z.string().min(8, "Password must be at least 8 characters");
const otp = z.string().length(6, "Code must be 6 digits");

export const signupSchema = z
    .object({
        name: z.string().trim().min(2).max(50),
        email,
        password,
        confirmPassword: z.string(),
        age: z.number().int().min(13).max(120),
        gender: z.number().refine((v) => Object.values(genderEnum).includes(v), "Invalid gender").optional(),
        phoneNumber: z.string().trim().optional(),
    })
    .refine((d) => d.password === d.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    });

export const emailOnlySchema = z.object({ email });
export const confirmEmailSchema = z.object({ email, otp });
export const loginSchema = z.object({ email, password: z.string().min(1) });
export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
export const resetPasswordSchema = z.object({ email, otp, newPassword: password });
export const googleSchema = z.object({ idToken: z.string().min(1) });
