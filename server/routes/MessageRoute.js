const express = require('express');
const router = express.Router();
const { SendMessage, GetMessages,GetChatList,MarkMessagesAsRead} = require('../controllers/SendMesssage');
const authMiddleware = require('../middleware/AuthMiddleware');

router.post('/send',authMiddleware,SendMessage);
router.get('/get-messages/:userId',authMiddleware,GetMessages);
router.get('/chat-list',authMiddleware,GetChatList);
router.put('/mark-read/:userId',authMiddleware,MarkMessagesAsRead);
module.exports = router;