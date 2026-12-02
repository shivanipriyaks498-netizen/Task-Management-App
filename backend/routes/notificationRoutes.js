
import express from "express";
import protect from "../middleware/authMiddleware.js";

import {
  subscribeToNotifications,
  unsubscribeFromNotifications,
  sendTestNotification,
} from "../controllers/notificationController.js";

const router = express.Router();

router.use(protect);

router.post("/subscribe", subscribeToNotifications);
router.post("/unsubscribe", unsubscribeFromNotifications);
router.post("/test", sendTestNotification);

export default router;
