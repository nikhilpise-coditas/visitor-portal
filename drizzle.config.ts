import { defineConfig } from "drizzle-kit";

// Used only by `npm run db:generate` to create SQL migration files from src/db/schema.ts.
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "file:./data/local.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  },
});
