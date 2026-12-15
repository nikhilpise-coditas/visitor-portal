/**
 * Database connection.
 *
 * - Local development: DATABASE_URL=file:./data/local.db (SQLite file)
 * - Production (Vercel): DATABASE_URL=libsql://... + DATABASE_AUTH_TOKEN (Turso)
 *
 * The same code works for both because Turso speaks the SQLite dialect.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

export type DB = LibSQLDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __vpClient?: Client; __vpDb?: DB };

export function resolveDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (url) return url;
  if (process.env.VERCEL) {
    throw new Error(
      "DATABASE_URL is not set. On Vercel the file system is read-only; create a Turso database and set DATABASE_URL and DATABASE_AUTH_TOKEN.",
    );
  }
  return "file:./data/local.db";
}

function ensureLocalDir(url: string) {
  if (!url.startsWith("file:")) return;
  const filePath = url.slice("file:".length);
  const dir = path.dirname(path.resolve(filePath));
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function getClient(): Client {
  if (!globalForDb.__vpClient) {
    const url = resolveDatabaseUrl();
    ensureLocalDir(url);
    globalForDb.__vpClient = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  }
  return globalForDb.__vpClient;
}

export function getDb(): DB {
  if (!globalForDb.__vpDb) {
    globalForDb.__vpDb = drizzle(getClient(), { schema });
  }
  return globalForDb.__vpDb;
}

/** Used by tests to point at a fresh database. */
export function resetDbForTests() {
  globalForDb.__vpClient?.close();
  globalForDb.__vpClient = undefined;
  globalForDb.__vpDb = undefined;
}
