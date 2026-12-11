import { Request } from "express";

export const getPagination = (req: Request) => {
    const page = Math.max(parseInt(String(req.query.page ?? "1"), 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(String(req.query.limit ?? "10"), 10) || 10, 1), 50);
    return { page, limit, skip: (page - 1) * limit };
};
