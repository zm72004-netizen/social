import { randomInt } from "crypto";

export const generateOtp = (): string => String(randomInt(100000, 1000000));
export const otpExpiry = (minutes = 10): Date => new Date(Date.now() + minutes * 60 * 1000);
