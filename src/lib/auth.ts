import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { db, id, now } from "./db";
import { HANDLE_RE, RESERVED_HANDLES } from "./validation";
import { hashPassword, verifyPassword } from "./passwords";
import type { User } from "./types";

const COOKIE = "verbatim_session";
const SESSION_TTL = 1000 * 60 * 60 * 24 * 30; // 30 days

const USER_COLUMNS = `id, handle, name, bio, location, website, pronouns,
  verified, post_count, follower_count, following_count, pinned_post_id,
  onboarded_at, created_at`;

export { hashPassword, verifyPassword };

// ── Sessions ─────────────────────────────────────────────────────────────────

export async function createSession(userId: string): Promise<void> {
  const sessionId = crypto.randomBytes(24).toString("base64url");
  const created = now();
  db.prepare(
    `INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)`,
  ).run(sessionId, userId, created, created + SESSION_TTL);

  const jar = await cookies();
  jar.set(COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL / 1000,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const sessionId = jar.get(COOKIE)?.value;
  if (sessionId) db.prepare(`DELETE FROM sessions WHERE id = ?`).run(sessionId);
  jar.delete(COOKIE);
}

/**
 * The signed-in user, or null. Cached per-request so that the dozen components
 * that need it share a single lookup.
 */
export const currentUser = cache(async (): Promise<User | null> => {
  const jar = await cookies();
  const sessionId = jar.get(COOKIE)?.value;
  if (!sessionId) return null;

  const row = db
    .prepare(
      `SELECT u.id, u.handle, u.name, u.bio, u.location, u.website, u.pronouns,
              u.verified, u.post_count, u.follower_count, u.following_count,
              u.pinned_post_id, u.onboarded_at, u.created_at, s.expires_at
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.id = ?`,
    )
    .get(sessionId) as (User & { expires_at: number }) | undefined;

  if (!row) return null;
  if (row.expires_at < now()) {
    db.prepare(`DELETE FROM sessions WHERE id = ?`).run(sessionId);
    return null;
  }
  const { expires_at: _expires, ...user } = row;
  return user;
});

export async function requireUser(): Promise<User> {
  const user = await currentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

// ── Registration ─────────────────────────────────────────────────────────────

export type FieldErrors = Record<string, string>;

export function createUser(input: {
  handle: string;
  name: string;
  email: string;
  password: string;
  bio?: string;
}): { user: User } | { errors: FieldErrors } {
  const errors: FieldErrors = {};
  const handle = input.handle.trim().replace(/^@/, "");
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (!HANDLE_RE.test(handle))
    errors.handle = "3–20 characters, letters, numbers and underscores only.";
  else if (RESERVED_HANDLES.has(handle.toLowerCase()))
    errors.handle = "That handle is reserved.";
  if (!name || name.length > 50) errors.name = "Tell us what to call you (50 characters max).";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.email = "That email doesn’t look right.";
  if (input.password.length < 8) errors.password = "Use at least 8 characters.";
  if (Object.keys(errors).length) return { errors };

  if (db.prepare(`SELECT 1 FROM users WHERE handle = ?`).get(handle))
    return { errors: { handle: "That handle is taken." } };
  if (db.prepare(`SELECT 1 FROM users WHERE email = ?`).get(email))
    return { errors: { email: "An account already uses that email." } };

  const userId = id("u_");
  db.prepare(
    `INSERT INTO users (id, handle, name, email, password_hash, bio, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(userId, handle, name, email, hashPassword(input.password), input.bio ?? "", now());

  const user = db
    .prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`)
    .get(userId) as User;
  return { user };
}

export function authenticate(
  identifier: string,
  password: string,
): { user: User } | { errors: FieldErrors } {
  const key = identifier.trim().replace(/^@/, "");
  const row = db
    .prepare(
      `SELECT ${USER_COLUMNS}, password_hash FROM users
        WHERE email = ? OR handle = ? LIMIT 1`,
    )
    .get(key.toLowerCase(), key) as (User & { password_hash: string }) | undefined;

  const failure = { errors: { form: "Those credentials don’t match an account." } };
  if (!row) {
    // Equalise timing so a missing account isn't distinguishable from a bad password.
    crypto.scryptSync(password, "verbatim", 64);
    return failure;
  }
  if (!verifyPassword(password, row.password_hash)) return failure;

  const { password_hash: _hash, ...user } = row;
  return { user };
}
