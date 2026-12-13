import { checkDatabase, pool } from '../config/db.js';

try {
  const info = await checkDatabase();
  console.log(`Connected to MySQL ${info.version} (database: ${info.db})`);
} catch (error) {
  console.error('Database connection failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
