/**
 * Helpers shared by every API route handler:
 *  - consistent JSON error format  { error: string, fields?: {...} }
 *  - authentication + permission check
 *  - CSRF protection (Origin must match Host for state-changing requests)
 */
import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { AppError, forbidden, unauthorized } from "@/lib/errors";
import { can, type Permission } from "@/lib/permissions";
import { fieldErrors } from "@/lib/validation";
import { getUserFromToken } from "@/services/auth.service";
import type { SessionUser } from "@/services/types";
import { SESSION_COOKIE } from "@/lib/auth/token";

type Ctx<P> = { params: Promise<P> };

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function errorResponse(err: unknown) {
  if (err instanceof AppError) {
    const body: Record<string, unknown> = { error: err.message };
    if (err.details && typeof err.details === "object") body.fields = err.details;
    return json(body, err.status);
  }
  if (err instanceof z.ZodError) {
    return json({ error: "Please correct the highlighted fields.", fields: fieldErrors(err) }, 400);
  }
  console.error("[api] unexpected error", err);
  return json({ error: "Something went wrong. Please try again." }, 500);
}

function assertSameOrigin(req: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  if (!origin) return; // non-browser clients (scripts) do not send Origin
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    if (new URL(origin).host !== host) throw forbidden("Cross-site request blocked.");
  } catch (e) {
    if (e instanceof AppError) throw e;
    throw forbidden("Cross-site request blocked.");
  }
}

export async function userFromRequest(req: NextRequest): Promise<SessionUser | null> {
  return getUserFromToken(req.cookies.get(SESSION_COOKIE)?.value);
}

/** Wrap a route handler that needs a signed-in user with a given permission. */
export function withAuth<P = Record<string, string>>(
  permission: Permission | null,
  handler: (req: NextRequest, user: SessionUser, params: P) => Promise<Response>,
) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      assertSameOrigin(req);
      const user = await userFromRequest(req);
      if (!user) throw unauthorized();
      if (permission && !can(user.role, permission)) throw forbidden();
      return await handler(req, user, (await ctx?.params) as P);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

/** Wrap a public route handler (e.g. login) with the same error handling + CSRF check. */
export function withPublic<P = Record<string, string>>(handler: (req: NextRequest, params: P) => Promise<Response>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      assertSameOrigin(req);
      return await handler(req, (await ctx?.params) as P);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export async function readJson(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new AppError(400, "Request body must be valid JSON.");
  }
}

export function parseId(value: string | undefined): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid id.");
  return id;
}
