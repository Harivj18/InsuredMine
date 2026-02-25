require('dotenv').config();
const express = require('express');
const path = require('path');
const uploadRoutes = require('./routes/upload');
const policyRoutes = require('./routes/policies');
const scheduledMessageRoutes = require('./routes/scheduledMessage');

const app = express();
app.use(express.json());

app.use('/api/upload', uploadRoutes);
app.use('/api/policies', policyRoutes);
app.use('/api/scheduled-messages', scheduledMessageRoutes);

app.get('/health', (req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ success: false, message: err.message || 'Internal server error' });
});

module.exports = app;
