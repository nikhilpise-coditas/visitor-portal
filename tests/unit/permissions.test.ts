import { describe, expect, it } from "vitest";
import { can, PERMISSIONS } from "@/lib/permissions";

describe("role permissions", () => {
  it("Super Admin can do everything", () => {
    for (const p of PERMISSIONS) expect(can("SUPER_ADMIN", p)).toBe(true);
  });

  it("HR schedules and edits interviews but cannot check in, see IDs or manage users", () => {
    expect(can("HR", "interview:view")).toBe(true);
    expect(can("HR", "interview:create")).toBe(true);
    expect(can("HR", "interview:update")).toBe(true);
    expect(can("HR", "interview:cancel")).toBe(true);
    expect(can("HR", "interview:delete")).toBe(false);
    expect(can("HR", "visit:check")).toBe(false);
    expect(can("HR", "document:upload")).toBe(false);
    expect(can("HR", "document:view")).toBe(false);
    expect(can("HR", "user:manage")).toBe(false);
    expect(can("HR", "audit:view")).toBe(false);
  });

  it("Security only views visits, checks in/out and handles ID documents", () => {
    expect(can("SECURITY", "interview:view")).toBe(true);
    expect(can("SECURITY", "visit:check")).toBe(true);
    expect(can("SECURITY", "document:upload")).toBe(true);
    expect(can("SECURITY", "document:view")).toBe(true);
    expect(can("SECURITY", "interview:create")).toBe(false);
    expect(can("SECURITY", "interview:update")).toBe(false);
    expect(can("SECURITY", "interview:cancel")).toBe(false);
    expect(can("SECURITY", "document:delete")).toBe(false);
    expect(can("SECURITY", "user:manage")).toBe(false);
  });

  it("no role means no access", () => {
    expect(can(null, "interview:view")).toBe(false);
  });
});
