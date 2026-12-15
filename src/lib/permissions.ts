/**
 * Role-based access control matrix.
 *
 * | Permission          | SUPER_ADMIN | HR | SECURITY |
 * |---------------------|:-----------:|:--:|:--------:|
 * | interview:view      |      Y      | Y  |    Y     |
 * | interview:create    |      Y      | Y  |          |
 * | interview:update    |      Y      | Y  |          |
 * | interview:cancel    |      Y      | Y  |          |
 * | interview:delete    |      Y      |    |          |
 * | visit:check         |      Y      |    |    Y     |  (check-in / check-out)
 * | document:view       |      Y      |    |    Y     |
 * | document:upload     |      Y      |    |    Y     |
 * | document:delete     |      Y      |    |          |
 * | user:manage         |      Y      |    |          |  (only Super Admin sees user details)
 * | audit:view          |      Y      |    |          |
 */
import type { Role } from "@/db/schema";

export const PERMISSIONS = [
  "interview:view",
  "interview:create",
  "interview:update",
  "interview:cancel",
  "interview:delete",
  "visit:check",
  "document:view",
  "document:upload",
  "document:delete",
  "user:manage",
  "audit:view",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const MATRIX: Record<Role, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  HR: ["interview:view", "interview:create", "interview:update", "interview:cancel"],
  SECURITY: ["interview:view", "visit:check", "document:view", "document:upload"],
};

export function can(role: Role | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return MATRIX[role]?.includes(permission) ?? false;
}

export function permissionsFor(role: Role): Permission[] {
  return [...MATRIX[role]];
}

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  HR: "HR",
  SECURITY: "Security Guard",
};
