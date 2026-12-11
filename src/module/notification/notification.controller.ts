import { Router } from "express";
import { authenticate } from "../../common/middleware/auth.middleware";
import { validate } from "../../common/middleware/validation.middleware";
import { asyncHandler } from "../../common/utilities/async-handler";
import { idParams } from "../../common/validation/common.validation";
import { notificationService } from "./notification.service";

const router = Router();
router.use(authenticate);

router.get("/", asyncHandler(notificationService.getMine));
router.patch("/read-all", asyncHandler(notificationService.markAllAsRead));
router.patch("/:id/read", validate({ params: idParams }), asyncHandler(notificationService.markAsRead));

export default router;
