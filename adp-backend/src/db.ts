import * as dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30_000,
});

// Neon suspends idle computes and drops their connections; without a listener
// that idle-client error is an uncaughtException and kills the process.
pool.on('error', (error) => {
  console.warn('Idle Postgres client error:', error.message);
});

export default pool;
