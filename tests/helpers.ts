/** Shared helpers for integration tests. */
import { createUser } from "@/services/users.service";
import { toSessionUser } from "@/services/auth.service";
import type { Role } from "@/db/schema";

let n = 0;

export async function makeUser(role: Role, password = "Passw0rd!") {
  n++;
  const u = await createUser(null, {
    username: `${role.toLowerCase()}.user${n}`,
    fullName: `${role} User ${n}`,
    email: null,
    role,
    password,
  });
  return { ...toSessionUser(u), password };
}

export const PDF = Buffer.from("%PDF-1.4\n%test\n%%EOF\n", "latin1");
export const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
export const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
