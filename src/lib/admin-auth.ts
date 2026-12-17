import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { and, eq, gt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { adminLoginGuard, adminSessions } from "@/db/schema";

const scrypt = promisify(scryptCallback);
const COOKIE = "fariman_admin";
const MAX_AGE = 8 * 60 * 60;
const digest = (value: string) => createHash("sha256").update(value).digest("hex");

function settings() {
  const username = process.env.ADMIN_USERNAME;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  const origin = process.env.ADMIN_ORIGIN;
  if (process.env.ADMIN_ENABLED !== "true" || !username || !passwordHash || !origin) return null;
  try {
    const url = new URL(origin);
    if (url.origin !== origin || (process.env.NODE_ENV === "production" && url.protocol !== "https:") || !["http:", "https:"].includes(url.protocol)) return null;
    if (process.env.NODE_ENV !== "production" && url.protocol === "http:" && !["localhost", "127.0.0.1"].includes(url.hostname)) return null;
  } catch { return null; }
  const parts = passwordHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt" || !/^[a-f0-9]{32}$/.test(parts[1]) || !/^[a-f0-9]{128}$/.test(parts[2])) return null;
  return { username, passwordHash, origin, version: digest(username + "\0" + passwordHash) };
}

export function validOrigin(request: Request) {
  const config = settings();
  return !!config && request.headers.get("origin") === config.origin;
}

export async function currentAdmin() {
  const config = settings();
  const token = (await cookies()).get(COOKIE)?.value;
  if (!config || !token || !/^[a-f0-9]{64}$/.test(token)) return false;
  const [session] = await db.select({ tokenHash: adminSessions.tokenHash }).from(adminSessions).where(and(
    eq(adminSessions.tokenHash, digest(token)), eq(adminSessions.credentialVersion, config.version), gt(adminSessions.expiresAt, new Date()),
  )).limit(1);
  return !!session;
}

export async function loginAdmin(username: string, password: string) {
  const config = settings();
  if (!config) return "disabled" as const;
  if (username.length > 200 || password.length > 1024) return "invalid" as const;
  return db.transaction(async (tx) => {
    // A single database-backed lock prevents parallel attempts bypassing the limit.
    await tx.execute(sql`select pg_advisory_xact_lock(7086210)`);
    await tx.insert(adminLoginGuard).values({ id: "admin" }).onConflictDoNothing();
    const [guard] = await tx.select().from(adminLoginGuard).where(eq(adminLoginGuard.id, "admin"));
    const now = Date.now();
    if (guard.lockedUntil && guard.lockedUntil.getTime() > now) return "locked" as const;
    const [, salt, expectedHex] = config.passwordHash.split(":");
    const derived = await scrypt(password, Buffer.from(salt, "hex"), 64) as Buffer;
    const expected = Buffer.from(expectedHex, "hex");
    const valid = timingSafeEqual(derived, expected) && username === config.username;
    if (!valid) {
      const attempts = guard.lockedUntil ? 1 : guard.attempts + 1;
      await tx.update(adminLoginGuard).set({ attempts: attempts >= 5 ? 0 : attempts, lockedUntil: attempts >= 5 ? new Date(now + 15 * 60_000) : null }).where(eq(adminLoginGuard.id, "admin"));
      return "invalid" as const;
    }
    await tx.update(adminLoginGuard).set({ attempts: 0, lockedUntil: null }).where(eq(adminLoginGuard.id, "admin"));
    await tx.delete(adminSessions).where(sql`${adminSessions.expiresAt} <= now()`);
    const token = randomBytes(32).toString("hex");
    await tx.insert(adminSessions).values({ tokenHash: digest(token), credentialVersion: config.version, expiresAt: new Date(now + MAX_AGE * 1000) });
    (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE });
    return "ok" as const;
  });
}

export async function logoutAdmin() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token && /^[a-f0-9]{64}$/.test(token)) await db.delete(adminSessions).where(eq(adminSessions.tokenHash, digest(token)));
  jar.delete(COOKIE);
}
