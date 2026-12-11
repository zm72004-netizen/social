import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";
import { badRequest } from "../utilities/errors";

type Schemas = { body?: ZodType; query?: ZodType; params?: ZodType };

export const validate =
    (schemas: Schemas) =>
    (req: Request, _res: Response, next: NextFunction) => {
        const issues: { key: string; path: string; message: string }[] = [];

        for (const key of ["body", "query", "params"] as const) {
            const schema = schemas[key];
            if (!schema) continue;
            const result = schema.safeParse(req[key]);
            if (!result.success) {
                issues.push(
                    ...result.error.issues.map((i) => ({ key, path: i.path.map(String).join("."), message: i.message }))
                );
            } else if (key === "body") {
                req.body = result.data; // cleaned body (trimmed, lowercased...)
            }
        }

        if (issues.length) return next(badRequest("Validation error", issues));
        next();
    };
