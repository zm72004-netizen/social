import express, { NextFunction, Request, Response } from "express";
import { globalHandilingError } from "./common/middleware/globalHandilingError";
import { notFound } from "./common/utilities/errors";
import { env } from "./config/env.service";
import { connectDB } from "./database/connection";
import authRouter from "./module/auth/auth.controller";
import commentRouter from "./module/comment/comment.controller";
import notificationRouter from "./module/notification/notification.controller";
import postRouter from "./module/post/post.controller";
import userRouter from "./module/user/user.controller";

const bootstrap = async () => {
    const app = express();
    app.use(express.json());

    app.get("/", (_req: Request, res: Response) => {
        res.status(200).json({ message: "Social App API is running" });
    });

    app.use("/auth", authRouter);
    app.use("/user", userRouter);
    app.use("/post", postRouter);
    app.use("/comment", commentRouter);
    app.use("/notification", notificationRouter);

    // unknown routes
    app.use((req: Request, _res: Response, next: NextFunction) => {
        next(notFound(`Route ${req.method} ${req.originalUrl} not found`));
    });

    // must be the LAST middleware
    app.use(globalHandilingError);

    await connectDB();
    app.listen(env.port, () => console.log(`Server running on port ${env.port}`));
};

bootstrap();
