import { Router } from "express";
import {
  getConfig,
  getImageKitAuth,
} from "../controllers/config.controller.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/config", getConfig);
router.get("/imagekit/auth", protect, requireRole("educator"), getImageKitAuth);
// Any signed-in user (student or educator) can sign an avatar image upload.
router.get("/imagekit/avatar-auth", protect, getImageKitAuth);

export default router;
