import "server-only";

import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { COOKIE } from "./cookie";
import { ensureSchema, sql } from "./db";

const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `s1$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, expected.length);
  return timingSafeEqual(expected, actual);
}

const digest = (token: string) => createHash("sha256").update(token).digest("hex");

/** Creates a session row and sets the cookie. Only a hash of the token is stored. */
export async function startSession(userId: number) {
  await ensureSchema();
  const token = randomBytes(32).toString("hex");
  await sql`
    INSERT INTO sessions (token_hash, user_id, expires_at)
    VALUES (${digest(token)}, ${userId}, now() + ${`${SESSION_DAYS} days`}::interval)`;
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * SESSION_DAYS,
    path: "/",
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    await ensureSchema();
    await sql`DELETE FROM sessions WHERE token_hash = ${digest(token)}`;
  }
  store.delete(COOKIE);
}

export type CurrentUser = { id: number; username: string };

export async function currentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  await ensureSchema();
  const rows = (await sql`
    SELECT u.id, u.username FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${digest(token)} AND s.expires_at > now()`) as CurrentUser[];
  return rows[0] ?? null;
}

/** Id of the signed-in user; sends everyone else to the login page. */
export async function requireUserId(): Promise<number> {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user.id;
}

/** If set, new accounts must enter this code. Leave unset for open sign-up. */
export function signupCode(): string | null {
  return process.env.SIGNUP_CODE || null;
}
