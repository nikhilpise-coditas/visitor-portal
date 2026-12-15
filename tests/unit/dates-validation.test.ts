import { describe, expect, it } from "vitest";
import { addDays, addMonths, formatTime12, isValidDateString, isValidTimeString, monthGrid, monthRange, todayInTimeZone } from "@/lib/dates";
import {
  interviewCreateSchema,
  interviewUpdateSchema,
  passwordSchema,
  userCreateSchema,
  userUpdateSchema,
  usernameSchema,
} from "@/lib/validation";

describe("dates", () => {
  it("validates dates and times", () => {
    expect(isValidDateString("2026-02-28")).toBe(true);
    expect(isValidDateString("2026-02-30")).toBe(false);
    expect(isValidDateString("2026-2-3")).toBe(false);
    expect(isValidTimeString("09:30")).toBe(true);
    expect(isValidTimeString("24:00")).toBe(false);
  });

  it("does date arithmetic across month/year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-01");
    expect(monthRange("2026-02-10")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
  });

  it("builds a Monday-first 6-week grid containing the whole month", () => {
    const grid = monthGrid("2026-12-08");
    expect(grid).toHaveLength(6);
    expect(grid[0][0]).toBe("2026-11-30"); // Dec 1 2026 is a Tuesday
    expect(grid.flat()).toContain("2026-12-31");
  });

  it("computes today in the office time zone", () => {
    // 20:00 UTC on Dec 8 is already Dec 9 in India (UTC+5:30)
    expect(todayInTimeZone("Asia/Kolkata", new Date("2026-12-08T20:00:00Z"))).toBe("2026-12-09");
    expect(todayInTimeZone("UTC", new Date("2026-12-08T20:00:00Z"))).toBe("2026-12-08");
  });

  it("formats 12h times", () => {
    expect(formatTime12("00:15")).toBe("12:15 AM");
    expect(formatTime12("13:05")).toBe("1:05 PM");
  });
});

describe("validation", () => {
  const valid = {
    candidateName: "  Asha  ",
    pocName: "Priya",
    interviewerName: "Amit",
    visitDate: "2026-12-10",
    slotStart: "10:00",
    slotEnd: "11:00",
    candidateEmail: "",
  };

  it("accepts and trims a valid interview", () => {
    const r = interviewCreateSchema.parse(valid);
    expect(r.candidateName).toBe("Asha");
    expect(r.candidateEmail).toBeNull();
  });

  it("rejects end time before start time", () => {
    const r = interviewCreateSchema.safeParse({ ...valid, slotEnd: "09:00" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["slotEnd"]);
  });

  it("rejects missing required fields and bad email", () => {
    const r = interviewCreateSchema.safeParse({ ...valid, candidateName: " ", candidateEmail: "nope" });
    expect(r.success).toBe(false);
    const paths = r.error!.issues.map((i) => i.path[0]);
    expect(paths).toContain("candidateName");
    expect(paths).toContain("candidateEmail");
  });

  it("partial user/interview updates leave omitted fields untouched", () => {
    expect(userUpdateSchema.parse({ isActive: false })).toEqual({ isActive: false });
    expect(userUpdateSchema.parse({ email: "" }).email).toBeNull();
    expect(interviewUpdateSchema.parse({ notes: "x" })).toEqual({ notes: "x" });
  });

  it("enforces username and password rules", () => {
    expect(usernameSchema.parse(" Nikhil.Pise ")).toBe("nikhil.pise");
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(usernameSchema.safeParse("bad name").success).toBe(false);
    expect(passwordSchema.safeParse("nikhil@123").success).toBe(true);
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("onlyletters").success).toBe(false);
    expect(userCreateSchema.safeParse({ username: "a.b", fullName: "A", role: "GUEST", password: "abcdefg1" }).success).toBe(false);
  });
});
