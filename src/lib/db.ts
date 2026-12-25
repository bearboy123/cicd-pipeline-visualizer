import { Pool } from 'pg';

const globalForPool = globalThis as typeof globalThis & { bookingsPool?: Pool };

export const pool = globalForPool.bookingsPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
});

if (process.env.NODE_ENV !== 'production') {
  globalForPool.bookingsPool = pool;
}
