require('dotenv').config();
const http = require('http');
const connectDB = require('./config/db');
const app = require('./app');
const { startCpuMonitor, CPU_THRESHOLD_PERCENT } = require('./services/cpuMonitor');
const { startScheduler } = require('./services/schedulerService');

const PORT = process.env.PORT || 3000;
const server = http.createServer(app);

function onCpuThreshold() {
  console.warn(`CPU usage reached ${CPU_THRESHOLD_PERCENT}%. Exiting for restart.`);
  server.close(() => {
    process.exit(1);
  });
  setTimeout(() => process.exit(1), 2000);
}

async function start() {
  await connectDB();
  startScheduler();
  startCpuMonitor(onCpuThreshold);

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Startup error:', err);
  process.exit(1);
});
