const express = require('express');
const scheduledMessageController = require('../controllers/scheduledMessageController');

const router = express.Router();

router.post('/', scheduledMessageController.createScheduled);
router.get('/', scheduledMessageController.listScheduled);
router.get('/inserted', scheduledMessageController.listInsertedMessages);

module.exports = router;
