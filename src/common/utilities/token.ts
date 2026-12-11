import { randomUUID } from "crypto";
import jwt, { JwtPayload } from "jsonwebtoken";
import { env } from "../../config/env.service";
import { tokenModel } from "../../database/model/token.model";
import { unauthorized } from "./errors";

export type TokenType = "access" | "refresh";

const ACCESS_TTL = 15 * 60; // 15 minutes
const REFRESH_TTL = 7 * 24 * 60 * 60; // 7 days

const secretOf = (type: TokenType) => (type === "access" ? env.jwtAccessSecret : env.jwtRefreshSecret);

export const generateToken = (userId: string, type: TokenType): string =>
    jwt.sign({ type }, secretOf(type), {
        subject: userId,
        jwtid: randomUUID(),
        expiresIn: type === "access" ? ACCESS_TTL : REFRESH_TTL,
    });

export const verifyToken = (token: string, type: TokenType): JwtPayload => {
    try {
        const payload = jwt.verify(token, secretOf(type)) as JwtPayload;
        if (payload.type !== type || !payload.sub || !payload.jti) throw new Error("wrong token");
        return payload;
    } catch {
        throw unauthorized("Invalid or expired token");
    }
};

// Access token + Refresh token pattern. Refresh token is stored so it can be revoked.
export const createSession = async (userId: string) => {
    const accessToken = generateToken(userId, "access");
    const refreshToken = generateToken(userId, "refresh");
    const decoded = jwt.decode(refreshToken) as JwtPayload;

    await tokenModel.create({
        jti: decoded.jti,
        userId,
        expiresAt: new Date((decoded.exp as number) * 1000),
    });

    return { accessToken, refreshToken };
};
