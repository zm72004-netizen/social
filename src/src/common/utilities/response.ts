import { Response } from "express";

export const response = ({
    res,
    message = "done",
    status = 200,
    data = null,
}: {
    res: Response;
    message?: string;
    status?: number;
    data?: unknown;
}): void => {
    res.status(status).json({ message, data });
};
