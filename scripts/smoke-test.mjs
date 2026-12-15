/**
 * End-to-end smoke test over real HTTP against a running portal.
 *
 *   BASE_URL=http://localhost:3000 npm run test:e2e
 *
 * Requires the demo users (`npm run db:seed:demo`). It creates one interview and one user,
 * then deletes the interview and deactivates the user, so it is safe to run repeatedly.
 * Do NOT point it at production unless the demo users exist there on purpose.
 */
const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN = { username: process.env.SMOKE_ADMIN_USER || "nikhil.pise", password: process.env.SMOKE_ADMIN_PASS || "nikhil@123" };
const HR = { username: "hr.priya", password: "Demo@1234" };
const SEC = { username: "security.ramesh", password: "Demo@1234" };

let passed = 0;
let failed = 0;
const check = (name, ok, extra = "") => {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "  PASS" : "  FAIL"}  ${name}${!ok && extra ? `  -> ${extra}` : ""}`);
};

async function call(path, { cookie, method = "GET", json, body, headers = {} } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(cookie ? { cookie } : {}), ...(json ? { "content-type": "application/json" } : {}), ...headers },
    body: json ? JSON.stringify(json) : body,
    redirect: "manual",
  });
  const type = res.headers.get("content-type") || "";
  const data = type.includes("json") ? await res.json() : await res.arrayBuffer();
  return { status: res.status, data, headers: res.headers };
}

async function login(creds) {
  const r = await call("/api/auth/login", { method: "POST", json: creds });
  const setCookie = r.headers.get("set-cookie") || "";
  check(`login ${creds.username}`, r.status === 200, `status ${r.status} ${JSON.stringify(r.data)}`);
  check(`session cookie is HttpOnly for ${creds.username}`, /HttpOnly/i.test(setCookie));
  return setCookie.split(";")[0];
}

function today(tz = process.env.APP_TIMEZONE || "Asia/Kolkata") {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

const PDF = new TextEncoder().encode("%PDF-1.4\n%smoke test\n%%EOF\n");

async function main() {
  console.log(`Smoke test against ${BASE}\n`);

  console.log("Public & auth");
  check("health endpoint ok", (await call("/api/health")).data?.status === "ok");
  check("API rejects anonymous users (401)", (await call("/api/interviews?from=2026-01-01&to=2026-01-01")).status === 401);
  const page = await call("/dashboard");
  check("pages redirect anonymous users to /login", [307, 308].includes(page.status) && page.headers.get("location")?.includes("/login"));
  check("wrong password rejected", (await call("/api/auth/login", { method: "POST", json: { ...HR, password: "nope-1234" } })).status === 401);
  check("security headers present", page.headers.get("x-frame-options") === "DENY");

  const admin = await login(ADMIN);
  const hr = await login(HR);
  const sec = await login(SEC);
  check("/api/auth/me returns role", (await call("/api/auth/me", { cookie: sec })).data?.user?.role === "SECURITY");

  console.log("\nRole-based access");
  check("HR cannot list users (403)", (await call("/api/users", { cookie: hr })).status === 403);
  check("Security cannot list users (403)", (await call("/api/users", { cookie: sec })).status === 403);
  check("Admin can list users", (await call("/api/users", { cookie: admin })).status === 200);
  check("HR cannot read audit log (403)", (await call("/api/audit", { cookie: hr })).status === 403);
  const d = today();
  check("Security can view the day list", (await call(`/api/interviews?from=${d}&to=${d}`, { cookie: sec })).status === 200);
  const newVisit = {
    candidateName: "Smoke Test Candidate",
    pocName: "Priya Sharma",
    interviewerName: "Amit Desai",
    visitDate: d,
    slotStart: "23:00",
    slotEnd: "23:30",
  };
  check("Security cannot schedule interviews (403)", (await call("/api/interviews", { cookie: sec, method: "POST", json: newVisit })).status === 403);
  check("invalid interview rejected with field errors", (await call("/api/interviews", { cookie: hr, method: "POST", json: { ...newVisit, slotEnd: "22:00" } })).data?.fields?.slotEnd !== undefined);
  check("cross-site POST blocked (CSRF)", (await call("/api/interviews", { cookie: hr, method: "POST", json: newVisit, headers: { origin: "https://evil.example" } })).status === 403);

  console.log("\nHR -> Security flow");
  const created = await call("/api/interviews", { cookie: hr, method: "POST", json: newVisit });
  check("HR schedules an interview (201)", created.status === 201, JSON.stringify(created.data));
  const id = created.data?.interview?.id;
  check("HR cannot check in (403)", (await call(`/api/interviews/${id}/check-in`, { cookie: hr, method: "POST" })).status === 403);
  check("Security cannot edit the interview (403)", (await call(`/api/interviews/${id}`, { cookie: sec, method: "PATCH", json: { notes: "x" } })).status === 403);
  check("check-in blocked until ID captured (409)", (await call(`/api/interviews/${id}/check-in`, { cookie: sec, method: "POST" })).status === 409);

  const fake = new FormData();
  fake.append("kind", "ID_PDF");
  fake.append("file", new Blob(["<html>not a pdf</html>"], { type: "application/pdf" }), "fake.pdf");
  check("disguised file rejected (400)", (await call(`/api/interviews/${id}/documents`, { cookie: sec, method: "POST", body: fake })).status === 400);

  const hrForm = new FormData();
  hrForm.append("kind", "ID_PDF");
  hrForm.append("file", new Blob([PDF], { type: "application/pdf" }), "id.pdf");
  check("HR cannot upload ID (403)", (await call(`/api/interviews/${id}/documents`, { cookie: hr, method: "POST", body: hrForm })).status === 403);

  const form = new FormData();
  form.append("kind", "ID_PDF");
  form.append("file", new Blob([PDF], { type: "application/pdf" }), "candidate-id.pdf");
  const up = await call(`/api/interviews/${id}/documents`, { cookie: sec, method: "POST", body: form });
  check("Security uploads photo ID PDF (201)", up.status === 201, JSON.stringify(up.data));
  const docId = up.data?.document?.id;
  const file = await call(`/api/interviews/${id}/documents/${docId}`, { cookie: sec });
  check("uploaded PDF served back with correct type", file.status === 200 && file.headers.get("content-type") === "application/pdf");
  check("HR cannot view ID documents (403)", (await call(`/api/interviews/${id}/documents/${docId}`, { cookie: hr })).status === 403);

  const ci = await call(`/api/interviews/${id}/check-in`, { cookie: sec, method: "POST" });
  check("Security checks candidate in", ci.data?.interview?.status === "CHECKED_IN", JSON.stringify(ci.data));
  const co = await call(`/api/interviews/${id}/check-out`, { cookie: sec, method: "POST" });
  check("Security checks candidate out", co.data?.interview?.status === "CHECKED_OUT" && !!co.data?.interview?.checkOutAt);
  const hrView = await call(`/api/interviews/${id}`, { cookie: hr });
  check("HR sees check-in/out times", !!hrView.data?.interview?.checkInAt && !!hrView.data?.interview?.checkOutAt);
  const cal = await call(`/api/calendar?from=${d}&to=${d}`, { cookie: hr });
  check("calendar counts include today", Array.isArray(cal.data?.days) && cal.data.days.length > 0);

  console.log("\nSuper Admin");
  const uname = `smoke.user.${Date.now().toString(36)}`;
  const nu = await call("/api/users", { cookie: admin, method: "POST", json: { username: uname, fullName: "Smoke User", role: "HR", password: "Smoke1234" } });
  check("Admin adds a new HR user", nu.status === 201, JSON.stringify(nu.data));
  check("duplicate username rejected (409)", (await call("/api/users", { cookie: admin, method: "POST", json: { username: uname, fullName: "Dup", role: "HR", password: "Smoke1234" } })).status === 409);
  const newCookie = await login({ username: uname, password: "Smoke1234" });
  check("new user can see the day view", (await call(`/api/interviews?from=${d}&to=${d}`, { cookie: newCookie })).status === 200);
  await call(`/api/users/${nu.data?.user?.id}`, { cookie: admin, method: "PATCH", json: { isActive: false } });
  check("deactivated user's session is revoked", (await call("/api/auth/me", { cookie: newCookie })).status === 401);
  const audit = await call("/api/audit", { cookie: admin });
  check("audit log records the flow", audit.data?.entries?.some((e) => e.action === "visit.checked_out"));
  check("Admin deletes the test interview", (await call(`/api/interviews/${id}`, { cookie: admin, method: "DELETE" })).status === 200);

  const out = await call("/api/auth/logout", { cookie: hr, method: "POST" });
  check("logout clears the cookie", /vp_session=;/.test(out.headers.get("set-cookie") || ""));

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error("Smoke test crashed:", e);
  process.exit(1);
});
