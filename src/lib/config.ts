/**
 * Central application configuration read from environment variables.
 * Every tunable business rule lives here so it is easy to find and change.
 */
export const config = {
  appName: "Visitor Portal",
  /** Office time zone - used to decide what "today" is for check-in. */
  timeZone: process.env.APP_TIMEZONE || "Asia/Kolkata",
  /** Login session lifetime. */
  sessionHours: 12,
  /** Lock an account for N minutes after M failed logins. */
  maxFailedLogins: 5,
  lockMinutes: 15,
  /** Max upload size for photo ID / webcam photo (Vercel's request limit is 4.5 MB). */
  maxUploadBytes: 3 * 1024 * 1024,
  /** Security must attach at least one ID document before checking a visitor in. */
  requireIdForCheckIn: (process.env.REQUIRE_ID_FOR_CHECKIN ?? "true") !== "false",
} as const;

const DEV_SECRET = "dev-only-insecure-secret-change-me-0123456789";

export function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  const weak = !secret || secret.length < 32 || secret === "change-me-to-a-long-random-string";
  if (weak) {
    const isProdRuntime =
      process.env.NODE_ENV === "production" &&
      !process.env.VITEST &&
      process.env.NEXT_PHASE !== "phase-production-build";
    if (isProdRuntime) {
      throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters in production.");
    }
    return new TextEncoder().encode(DEV_SECRET);
  }
  return new TextEncoder().encode(secret);
}
