/**
 * Cluster mode entry point — utilizes all CPU cores in production.
 *
 * Usage: node src/cluster.js
 * In docker-compose / production, set CMD to ["node", "src/cluster.js"]
 *
 * In development, just use `node src/server.js` (single process is easier to debug).
 *
 * Auto-detection: if CLUSTER_WORKERS env var is set, uses that count.
 * Otherwise: in prod uses os.cpus().length, in dev uses 1.
 */

const cluster = require('cluster');
const os = require('os');
require('dotenv').config();

const isProd = process.env.NODE_ENV === 'production';
const cpuCount = os.cpus().length;
const workersFromEnv = parseInt(process.env.CLUSTER_WORKERS);
const numWorkers = workersFromEnv || (isProd ? cpuCount : 1);

if (cluster.isPrimary && numWorkers > 1) {
  console.log(`🚀 Cluster mode: starting ${numWorkers} workers on ${cpuCount} CPU cores`);

  for (let i = 0; i < numWorkers; i++) {
    cluster.fork();
  }

  cluster.on('exit', (worker, code, signal) => {
    console.warn(`⚠️  Worker ${worker.process.pid} died (code=${code}, signal=${signal}). Restarting...`);
    cluster.fork();
  });

  // Graceful shutdown
  const shutdown = (signal) => {
    console.log(`Received ${signal}, shutting down workers...`);
    for (const id in cluster.workers) {
      cluster.workers[id].kill(signal);
    }
    setTimeout(() => process.exit(0), 5000);
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
} else {
  // Worker process or single-process mode
  require('./server.js');
}
