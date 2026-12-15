import type { Role } from "@/db/schema";

/** The signed-in user as seen by services and pages (never includes the password hash). */
export interface SessionUser {
  id: number;
  username: string;
  fullName: string;
  role: Role;
}
