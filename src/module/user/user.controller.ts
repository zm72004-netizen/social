import { Router } from "express";
import { authenticate } from "../../common/middleware/auth.middleware";
import { validate } from "../../common/middleware/validation.middleware";
import { asyncHandler } from "../../common/utilities/async-handler";
import { idParams } from "../../common/validation/common.validation";
import { userService } from "./user.service";
import { changePasswordSchema, privacySchema, searchSchema, updateProfileSchema } from "./user.validation";

const router = Router();
router.use(authenticate);

// static routes first, then the ones with :id
router.get("/profile", asyncHandler(userService.getMyProfile));
router.patch("/profile", validate({ body: updateProfileSchema }), asyncHandler(userService.updateProfile));
router.patch("/change-password", validate({ body: changePasswordSchema }), asyncHandler(userService.changePassword));
router.patch("/privacy", validate({ body: privacySchema }), asyncHandler(userService.updatePrivacy));
router.get("/search", validate({ query: searchSchema }), asyncHandler(userService.search));
router.get("/suggestions", asyncHandler(userService.suggestions));

router.get("/:id", validate({ params: idParams }), asyncHandler(userService.getProfile));
router.get("/:id/followers", validate({ params: idParams }), asyncHandler(userService.getFollowers));
router.get("/:id/following", validate({ params: idParams }), asyncHandler(userService.getFollowing));
router.post("/:id/follow", validate({ params: idParams }), asyncHandler(userService.follow));
router.delete("/:id/follow", validate({ params: idParams }), asyncHandler(userService.unfollow));

export default router;
