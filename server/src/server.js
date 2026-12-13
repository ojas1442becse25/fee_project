import app from './app.js';
import { env } from './config/env.js';
import { checkDatabase, pool } from './config/db.js';

async function start() {
  try {
    const info = await checkDatabase();
    console.log(`[avenza-api] MySQL ${info.version} connected (${info.db})`);
  } catch (error) {
    console.error('[avenza-api] Could not reach MySQL:', error.message);
    console.error('[avenza-api] Check server/.env and run the database scripts first.');
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(`[avenza-api] listening on http://127.0.0.1:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    console.log(`[avenza-api] ${signal} received, shutting down.`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
