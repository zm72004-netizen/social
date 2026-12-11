import { Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import { providerEnum } from "../../common/Enums/index.enum";
import { env } from "../../config/env.service";
import { userModel } from "../../database/model/model.schema";
import { tokenModel } from "../../database/model/token.model";
import { badRequest, conflict, forbidden, notFound, unauthorized } from "../../common/utilities/errors";
import { otpTemplate, sendEmail } from "../../common/utilities/email";
import { compare, hash } from "../../common/utilities/hash";
import { generateOtp, otpExpiry } from "../../common/utilities/otp";
import { response } from "../../common/utilities/response";
import { sanitizeUser } from "../../common/utilities/sanitize";
import { createSession, verifyToken } from "../../common/utilities/token";

const googleClient = new OAuth2Client(env.googleClientId);

class AuthService {
    // POST /auth/signup
    signup = async (req: Request, res: Response) => {
        const { name, email, password, age, gender, phoneNumber } = req.body;

        if (await userModel.findOne({ email })) throw conflict("Email already exists");

        const otp = generateOtp();
        const user = await userModel.create({
            name,
            email,
            age,
            gender,
            phoneNumber,
            password: await hash(password),
            emailOTP: { code: await hash(otp), expiresAt: otpExpiry() },
        });

        await sendEmail({ to: email, subject: "Confirm your email", html: otpTemplate("Email verification", otp) });

        return response({
            res,
            message: "Account created. Check your email for the verification code",
            status: 201,
            data: { id: user._id, email: user.email },
        });
    };

    // POST /auth/confirm-email
    confirmEmail = async (req: Request, res: Response) => {
        const { email, otp } = req.body;

        const user = await userModel.findOne({ email, provider: providerEnum.system });
        if (!user) throw notFound("User not found");
        if (user.isVerified) throw conflict("Email is already verified");

        const saved = user.emailOTP;
        if (!saved?.code || !saved.expiresAt) throw badRequest("No verification code, please request a new one");
        if (saved.expiresAt.getTime() < Date.now()) throw badRequest("Code expired, please request a new one");
        if (!(await compare(otp, saved.code))) throw badRequest("Invalid code");

        user.isVerified = true;
        user.set("emailOTP", undefined);
        await user.save();

        return response({ res, message: "Email verified successfully", status: 200, data: null });
    };

    // POST /auth/resend-otp
    resendOtp = async (req: Request, res: Response) => {
        const { email } = req.body;

        const user = await userModel.findOne({ email, provider: providerEnum.system });
        if (!user) throw notFound("User not found");
        if (user.isVerified) throw conflict("Email is already verified");

        const otp = generateOtp();
        user.set("emailOTP", { code: await hash(otp), expiresAt: otpExpiry() });
        await user.save();
        await sendEmail({ to: email, subject: "Confirm your email", html: otpTemplate("Email verification", otp) });

        return response({ res, message: "A new code was sent to your email", status: 200, data: null });
    };

    // POST /auth/login  ->  access token + refresh token
    login = async (req: Request, res: Response) => {
        const { email, password } = req.body;

        const user = await userModel.findOne({ email, provider: providerEnum.system });
        if (!user || !(await compare(password, user.password as string))) {
            throw unauthorized("Invalid email or password");
        }
        if (!user.isVerified) throw forbidden("Please verify your email first");

        const tokens = await createSession(user._id.toString());

        return response({
            res,
            message: "Logged in successfully",
            status: 200,
            data: { user: sanitizeUser(user), ...tokens },
        });
    };

    // POST /auth/refresh-token  (rotation: old refresh token is revoked, a new pair is issued)
    refreshToken = async (req: Request, res: Response) => {
        const payload = verifyToken(req.body.refreshToken, "refresh");

        const stored = await tokenModel.findOneAndDelete({ jti: payload.jti, userId: payload.sub });
        if (!stored) throw unauthorized("Refresh token was revoked");

        const user = await userModel.findById(payload.sub);
        if (!user) throw unauthorized("User no longer exists");
        if (user.changeCredentialsTime && (payload.iat as number) * 1000 < user.changeCredentialsTime.getTime()) {
            throw unauthorized("Session expired, please login again");
        }

        const tokens = await createSession(user._id.toString());
        return response({ res, message: "Token refreshed", status: 200, data: tokens });
    };

    // POST /auth/logout  (revoke one refresh token)
    logout = async (req: Request, res: Response) => {
        const payload = verifyToken(req.body.refreshToken, "refresh");
        await tokenModel.deleteOne({ jti: payload.jti });
        return response({ res, message: "Logged out", status: 200, data: null });
    };

    // POST /auth/logout-all  (revoke every session of the logged-in user)
    logoutAll = async (req: Request, res: Response) => {
        const me = req.user!;
        await tokenModel.deleteMany({ userId: me._id });
        me.changeCredentialsTime = new Date();
        await me.save();
        return response({ res, message: "Logged out from all devices", status: 200, data: null });
    };

    // POST /auth/forgot-password
    forgotPassword = async (req: Request, res: Response) => {
        const { email } = req.body;

        const user = await userModel.findOne({ email, provider: providerEnum.system, isVerified: true });
        if (user) {
            const otp = generateOtp();
            user.set("passwordOTP", { code: await hash(otp), expiresAt: otpExpiry() });
            await user.save();
            await sendEmail({ to: email, subject: "Reset your password", html: otpTemplate("Password reset", otp) });
        }

        // same answer either way so nobody can discover which emails exist
        return response({
            res,
            message: "If the email exists, a reset code was sent",
            status: 200,
            data: null,
        });
    };

    // POST /auth/reset-password
    resetPassword = async (req: Request, res: Response) => {
        const { email, otp, newPassword } = req.body;

        const user = await userModel.findOne({ email, provider: providerEnum.system });
        const saved = user?.passwordOTP;
        if (!user || !saved?.code || !saved.expiresAt) throw badRequest("Invalid or expired code");
        if (saved.expiresAt.getTime() < Date.now()) throw badRequest("Invalid or expired code");
        if (!(await compare(otp, saved.code))) throw badRequest("Invalid or expired code");

        user.password = await hash(newPassword);
        user.set("passwordOTP", undefined);
        user.changeCredentialsTime = new Date(); // kills old access tokens
        await user.save();
        await tokenModel.deleteMany({ userId: user._id }); // kills refresh tokens

        return response({ res, message: "Password reset successfully, please login", status: 200, data: null });
    };

    // POST /auth/google  { idToken }  (Google sign-in)
    googleLogin = async (req: Request, res: Response) => {
        const ticket = await googleClient
            .verifyIdToken({ idToken: req.body.idToken, audience: env.googleClientId })
            .catch(() => null);
        const payload = ticket?.getPayload();
        if (!payload?.email || !payload.email_verified) throw badRequest("Invalid Google account");

        const email = payload.email.toLowerCase();
        let user = await userModel.findOne({ email });

        if (user && user.provider !== providerEnum.google) {
            throw conflict("This email is registered with a password, please login with it");
        }
        if (!user) {
            user = await userModel.create({
                name: payload.name ?? email,
                email,
                provider: providerEnum.google,
                isVerified: true,
                profileImage: payload.picture,
            });
        }

        const tokens = await createSession(user._id.toString());
        return response({
            res,
            message: "Logged in with Google",
            status: 200,
            data: { user: sanitizeUser(user), ...tokens },
        });
    };
}

export const authService = new AuthService();
