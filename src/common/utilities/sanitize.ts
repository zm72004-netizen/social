import { UserDocument } from "../../database/model/model.schema";

// never send password / otp / tokens to the client
export const sanitizeUser = (u: UserDocument) => ({
    id: u._id,
    name: u.name,
    email: u.email,
    age: u.age,
    gender: u.gender,
    phoneNumber: u.phoneNumber,
    role: u.role,
    provider: u.provider,
    profileImage: u.profileImage,
    coverImage: u.coverImage,
    isVerified: u.isVerified,
    isPrivate: u.isPrivate,
    followersCount: u.followers.length,
    followingCount: u.following.length,
    createdAt: (u as any).createdAt,
});

export const publicUser = (u: UserDocument) => ({
    id: u._id,
    name: u.name,
    profileImage: u.profileImage,
    isPrivate: u.isPrivate,
    followersCount: u.followers.length,
    followingCount: u.following.length,
});
