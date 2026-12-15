/**
 * Runs before every test file: points the app at a brand-new SQLite file and applies migrations,
 * so each file starts from an empty database and never touches data/local.db.
 */
import fs from "node:fs";
import path from "node:path";
import { beforeAll } from "vitest";
import { migrate } from "drizzle-orm/libsql/migrator";

const dir = path.resolve(".tmp");
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `test-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
process.env.DATABASE_URL = `file:${file}`;
process.env.AUTH_SECRET = "test-secret-test-secret-test-secret-0123456789";
process.env.APP_TIMEZONE = "Asia/Kolkata";

beforeAll(async () => {
  const { getDb, resetDbForTests } = await import("@/db/client");
  resetDbForTests();
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
});
