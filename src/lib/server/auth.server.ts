import { randomUUID } from "node:crypto";
import { deleteCookie, getCookie, setCookie } from "@tanstack/start-server-core";

import type { User, UserRole } from "@/lib/types";
import { getDb, getPublicUserById, mapUser } from "./db.server";
import { verifyPassword } from "./password.server";

const sessionCookie = "rubens_session";
const sessionDays = 7;

type UserAuthRow = Record<string, unknown> & {
  id: string;
  password_hash: string;
  password_salt: string;
};

function cookieOptions(maxAge?: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export function signIn(email: string, password: string): User {
  const row = getDb()
    .prepare(
      `
    SELECT u.id, u.name, u.email, u.phone, u.role, u.avatar, u.password_hash, u.password_salt,
      COALESCE(c.address, ch.address, '') AS address,
      COALESCE(c.city, ch.city, '') AS city
    FROM users u
    LEFT JOIN clients c ON c.user_id = u.id
    LEFT JOIN chauffeurs ch ON ch.user_id = u.id
    WHERE lower(u.email) = lower(?)
  `,
    )
    .get(email) as UserAuthRow | undefined;

  if (!row || !verifyPassword(password, String(row.password_salt), String(row.password_hash))) {
    throw new Error("Email ou mot de passe incorrect.");
  }

  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + sessionDays * 24 * 60 * 60 * 1000).toISOString();
  getDb()
    .prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)")
    .run(sessionId, row.id, expiresAt);
  setCookie(sessionCookie, sessionId, cookieOptions(sessionDays * 24 * 60 * 60));

  return mapUser(row);
}

export function getCurrentUser(): User | null {
  const sessionId = getCookie(sessionCookie);
  if (!sessionId) return null;

  const session = getDb()
    .prepare("SELECT user_id AS userId, expires_at AS expiresAt FROM sessions WHERE id = ?")
    .get(sessionId) as { userId: string; expiresAt: string } | undefined;

  if (!session) return null;

  if (new Date(session.expiresAt).getTime() <= Date.now()) {
    getDb().prepare("DELETE FROM sessions WHERE id = ?").run(sessionId);
    deleteCookie(sessionCookie, cookieOptions(0));
    return null;
  }

  return getPublicUserById(session.userId);
}

export function signOut() {
  const sessionId = getCookie(sessionCookie);
  if (sessionId) {
    getDb().prepare("DELETE FROM sessions WHERE id = ?").run(sessionId);
  }
  deleteCookie(sessionCookie, cookieOptions(0));
}

export function requireUser() {
  const user = getCurrentUser();
  if (!user) throw new Error("Authentification requise.");
  return user;
}

export function requireRole(role: UserRole) {
  const user = requireUser();
  if (user.role !== role) throw new Error("Accès non autorisé.");
  return user;
}
