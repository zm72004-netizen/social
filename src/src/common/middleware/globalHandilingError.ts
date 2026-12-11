import { NextFunction, Request, Response } from "express";
import { env } from "../../config/env.service";
import { response } from "../utilities/response";

export const globalHandilingError = (err: any, _req: Request, res: Response, _next: NextFunction) => {
    response({
        res,
        message: err.message,
        status: err.status ?? 500,
        data: {
            message: err.message,
            // stack only outside production
            stack: env.mood === "production" ? undefined : err.stack,
            extra: err.cause ?? null,
        },
    });
};
