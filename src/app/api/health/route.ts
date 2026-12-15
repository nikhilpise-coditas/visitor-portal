/** GET /api/health - uptime check for monitoring (verifies the database is reachable). */
import { NextResponse } from "next/server";
import { getClient } from "@/db/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getClient().execute("select 1");
    return NextResponse.json({ status: "ok", time: new Date().toISOString() });
  } catch {
    return NextResponse.json({ status: "error", message: "database unreachable" }, { status: 503 });
  }
}
