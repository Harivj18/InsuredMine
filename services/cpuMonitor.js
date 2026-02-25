const os = require('os');

const CPU_THRESHOLD_PERCENT = 70;
const CHECK_INTERVAL_MS = 2000;

function getCpuUsagePercent() {
  const cpus = os.cpus();
  let totalIdle = 0;
  let totalTick = 0;
  for (const cpu of cpus) {
    for (const type in cpu.times) {
      totalTick += cpu.times[type];
    }
    totalIdle += cpu.times.idle;
  }
  const idle = totalIdle / cpus.length;
  const total = totalTick / cpus.length;
  const usage = total === 0 ? 0 : 100 - (100 * idle / total);
  return Math.round(usage * 100) / 100;
}

function getCpuUsagePercentOverInterval(intervalMs = 500) {
  return new Promise((resolve) => {
    const start = cpuSnapshot();
    setTimeout(() => {
      const end = cpuSnapshot();
      const totalDelta = end.total - start.total;
      const idleDelta = end.idle - start.idle;
      const usage = totalDelta === 0 ? 0 : 100 - (100 * idleDelta / totalDelta);
      resolve(Math.min(100, Math.max(0, Math.round(usage * 100) / 100)));
    }, intervalMs);
  });
}

function cpuSnapshot() {
  const cpus = os.cpus();
  let totalIdle = 0;
  let totalTick = 0;
  for (const cpu of cpus) {
    for (const type in cpu.times) {
      totalTick += cpu.times[type];
    }
    totalIdle += cpu.times.idle;
  }
  return { idle: totalIdle / cpus.length, total: totalTick / cpus.length };
}

function startCpuMonitor(onThresholdReached) {
  const intervalId = setInterval(async () => {
    try {
      const usage = await getCpuUsagePercentOverInterval(500);
      if (usage >= CPU_THRESHOLD_PERCENT) {
        console.warn(`[CPU Monitor] Usage ${usage}% >= ${CPU_THRESHOLD_PERCENT}%. Triggering restart.`);
        clearInterval(intervalId);
        if (typeof onThresholdReached === 'function') {
          onThresholdReached();
        }
      }
    } catch (e) {
      console.error('[CPU Monitor] Error:', e.message);
    }
  }, CHECK_INTERVAL_MS);

  return () => clearInterval(intervalId);
}

module.exports = { startCpuMonitor, getCpuUsagePercent, getCpuUsagePercentOverInterval, CPU_THRESHOLD_PERCENT };
