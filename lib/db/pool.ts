import { Pool } from "pg";

declare global {
  var __fractionsTutorPool: Pool | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured. Copy .env.example to .env.local.");
  }
  return new Pool({ connectionString, max: 5 });
}

export const pool = global.__fractionsTutorPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  global.__fractionsTutorPool = pool;
}
