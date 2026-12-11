import { NextFunction, Request, Response } from "express";
import { tokenEnum } from "../Enums/index.enum";
import { UserDocument, userModel } from "../../database/model/model.schema";
import { asyncHandler } from "../utilities/async-handler";
import { unauthorized } from "../utilities/errors";
import { verifyToken } from "../utilities/token";

declare global {
    namespace Express {
        interface Request {
            user?: UserDocument;
        }
    }
}

// Authorization: Bearer <accessToken>
export const authenticate = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header) throw unauthorized("Authorization header is missing");

    const [scheme, token] = header.split(" ");
    if (!token || scheme.toLowerCase() !== tokenEnum[tokenEnum.bearer]) {
        throw unauthorized("Token must be sent as: Bearer <token>");
    }

    const payload = verifyToken(token, "access");

    const user = await userModel.findById(payload.sub);
    if (!user) throw unauthorized("User no longer exists");
    if (!user.isVerified) throw unauthorized("Please verify your email first");

    // tokens issued before a password change / logout-all are rejected
    if (user.changeCredentialsTime && (payload.iat as number) * 1000 < user.changeCredentialsTime.getTime()) {
        throw unauthorized("Session expired, please login again");
    }

    req.user = user;
    next();
});
