import mongoose, { HydratedDocument, InferSchemaType } from "mongoose";
import { genderEnum, providerEnum, roleEnum } from "../../common/Enums/index.enum";

const numericValues = (e: object): number[] =>
    Object.values(e).filter((v): v is number => typeof v === "number");

const otpShape = {
    code: { type: String },
    expiresAt: { type: Date },
};

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, trim: true, lowercase: true },
        age: {
            type: Number,
            required: function (this: any) {
                return this.provider === providerEnum.system;
            },
        },
        password: {
            type: String,
            required: function (this: any) {
                return this.provider === providerEnum.system;
            },
        },
        role: { type: String, enum: roleEnum, default: roleEnum.user },
        gender: { type: Number, enum: numericValues(genderEnum) },
        phoneNumber: { type: String, required: false },
        isVerified: { type: Boolean, default: false },
        provider: { type: Number, enum: numericValues(providerEnum), default: providerEnum.system },
        profileImage: { type: String, default: undefined },
        coverImage: { type: [String], default: undefined },

        // privacy
        isPrivate: { type: Boolean, default: false },

        // follow system
        followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "user" }],
        following: [{ type: mongoose.Schema.Types.ObjectId, ref: "user" }],

        // otp codes (hashed)
        emailOTP: otpShape,
        passwordOTP: otpShape,

        // any token issued before this date is invalid
        changeCredentialsTime: { type: Date },
    },
    {
        timestamps: true, //createdAt , updatedAt
        strict: true,
    }
);

export type UserDocument = HydratedDocument<InferSchemaType<typeof userSchema>>;
export const userModel = mongoose.model("user", userSchema);
