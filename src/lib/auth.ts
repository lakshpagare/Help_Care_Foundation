import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { connectDB } from "./db";
import { env } from "./env";
import { can, type Action, type Module } from "./permissions";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession, verifySession, type SessionPayload } from "./session-token";
import { User } from "@/models";

export type AdminSession = SessionPayload;

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export async function createSessionCookie(p: SessionPayload) {
  const token = await signSession(p);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "strict", // also our primary CSRF defence for cookie-authenticated mutations
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/**
 * Full server-side session check: verifies JWT *and* that the user still exists, is active,
 * and the token version matches (so deactivation / password change revokes sessions).
 */
export async function getSession(): Promise<AdminSession | null> {
  const jar = await cookies();
  const payload = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  try {
    await connectDB();
    const u = await User.findById(payload.sub).select("role active sessionVersion name email").lean<{
      role: string; active: boolean; sessionVersion: number; name: string; email: string;
    }>();
    if (!u || !u.active || (u.sessionVersion ?? 1) !== payload.ver) return null;
    return { ...payload, role: u.role, name: u.name, email: u.email };
  } catch {
    return null;
  }
}

/** For admin pages (Server Components): redirect to login if unauthenticated / unauthorized. */
export async function requirePageAccess(module: Module, action: Action = "read") {
  const s = await getSession();
  if (!s) redirect("/admin/login");
  if (!can(s.role, module, action)) redirect("/admin/dashboard?denied=" + module);
  return s;
}
