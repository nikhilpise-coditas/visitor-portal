/**
 * Apply SQL migrations from /drizzle to the database in DATABASE_URL.
 * Safe to run repeatedly - already-applied migrations are skipped.
 * Runs automatically on Vercel through the `vercel-build` script.
 */
import "./load-env";
import { migrate } from "drizzle-orm/libsql/migrator";
import { getClient, getDb, resolveDatabaseUrl } from "../src/db/client";

async function main() {
  const url = resolveDatabaseUrl();
  console.log(`[migrate] database: ${url.startsWith("file:") ? url : url.replace(/\/\/.*@/, "//***@")}`);
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
  console.log("[migrate] done");
  getClient().close();
}

main().catch((err) => {
  console.error("[migrate] failed:", err);
  process.exit(1);
});
