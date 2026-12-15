/**
 * Signed session tokens (JWT, HS256) stored in an httpOnly cookie.
 * This file has no Next.js imports so it can be unit-tested directly.
 */
import { jwtVerify, SignJWT } from "jose";
import { config, getAuthSecret } from "@/lib/config";

export const SESSION_COOKIE = "vp_session";

export interface SessionClaims {
  /** user id */
  uid: number;
  /** users.session_version at login time - bumping it logs the user out everywhere */
  ver: number;
}

export async function signSessionToken(claims: SessionClaims): Promise<string> {
  return new SignJWT({ uid: claims.uid, ver: claims.ver })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${config.sessionHours}h`)
    .setIssuer("visitor-portal")
    .sign(getAuthSecret());
}

export async function verifySessionToken(token: string | undefined | null): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getAuthSecret(), {
      issuer: "visitor-portal",
      algorithms: ["HS256"],
    });
    if (typeof payload.uid !== "number" || typeof payload.ver !== "number") return null;
    return { uid: payload.uid, ver: payload.ver };
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: config.sessionHours * 60 * 60,
  };
}
