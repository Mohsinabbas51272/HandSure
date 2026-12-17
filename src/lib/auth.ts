import crypto from "node:crypto";
import { cookies } from "next/headers";
import { queryOne } from "./db";
import type { User } from "./types";

const COOKIE_NAME = "handsure_session";
const SECRET = process.env.AUTH_SECRET || "handsure-local-dev-secret-2026";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const hash = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (hash.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(hash, keyBuf);
}

export function signSessionToken(userId: number): string {
  const payload = `${userId}.${Date.now()}`;
  const sig = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [idStr, ts, sig] = parts;
  const payload = `${idStr}.${ts}`;
  const expected = crypto.createHmac("sha256", SECRET).update(payload).digest("hex");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const id = Number(idStr);
  return Number.isFinite(id) ? id : null;
}

export async function getSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const userId = verifySessionToken(token);
  if (!userId) return null;
  const row = await queryOne<User>(
    "SELECT id, name, email, phone, role, technician_id, city FROM users WHERE id = $1",
    [userId]
  );
  return row ?? null;
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
