import dotenv from "dotenv";
import path from "path";

dotenv.config({
    path: path.resolve(process.env.NODE_ENV === "production" ? "./.env.prod" : "./.env.dev"),
});

const port = Number(process.env.PORT) || 3000;
const mood = process.env.MOOD as string;
const dburi = process.env.DATABASE_URI as string;

const jwtAccessSecret = process.env.JWT_ACCESS_SECRET as string;
const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET as string;

const email = process.env.EMAIL as string;
const emailPass = process.env.EMAIL_PASS as string;

const googleClientId = process.env.GOOGLE_CLIENT_ID as string;

export const env = {
    port,
    mood,
    dburi,
    jwtAccessSecret,
    jwtRefreshSecret,
    email,
    emailPass,
    googleClientId,
};
