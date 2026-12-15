/** Password hashing with bcrypt (pure JS - works on Vercel serverless without native builds). */
import bcrypt from "bcryptjs";

const ROUNDS = 10;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

let dummyHash: Promise<string> | null = null;

/** Compare against a throwaway hash so a wrong username takes as long as a wrong password. */
export async function burnPasswordCheck(plain: string): Promise<void> {
  dummyHash ??= bcrypt.hash("timing-equaliser-not-a-real-password", ROUNDS);
  await bcrypt.compare(plain, await dummyHash);
}
