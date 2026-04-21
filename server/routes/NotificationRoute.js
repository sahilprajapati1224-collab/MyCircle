const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const {
  getNotifications,
  markNotificationsAsRead,
  unreadNotificationCount,
} = require("../controllers/NotificationController");

router.get("/", authMiddleware, getNotifications);
router.get("/unread-count", authMiddleware, unreadNotificationCount);
router.put("/mark-read", authMiddleware, markNotificationsAsRead);

module.exports = router;