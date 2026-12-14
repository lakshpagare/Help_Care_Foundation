import "server-only";
import { NextResponse } from "next/server";
import { z, ZodError, type ZodType } from "zod";
import mongoose from "mongoose";
import { connectDB, DbNotConfiguredError } from "./db";
import { getSession, type AdminSession } from "./auth";
import { can, type Action, type Module } from "./permissions";
import { clientIp, rateLimit } from "./rate-limit";
import { env } from "./env";

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export const ok = <T>(data: T, init?: ResponseInit) => NextResponse.json({ ok: true, data }, init);
export const fail = (status: number, error: string, details?: unknown) =>
  NextResponse.json({ ok: false, error, details }, { status });

/** Safe error mapping — never leaks stack traces or internals. */
export function handleError(e: unknown) {
  if (e instanceof HttpError) return fail(e.status, e.message, e.details);
  if (e instanceof ZodError) return fail(422, "Validation failed", z.flattenError(e).fieldErrors);
  if (e instanceof DbNotConfiguredError) return fail(503, "Database is not configured yet.");
  if (e instanceof mongoose.Error.ValidationError) return fail(422, "Validation failed", Object.keys(e.errors));
  if (e instanceof mongoose.Error.CastError) return fail(400, "Invalid identifier");
  if ((e as { code?: number })?.code === 11000) return fail(409, "A record with the same unique value already exists.");
  console.error("[api] unexpected error:", e);
  return fail(500, "Something went wrong. Please try again.");
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
  return schema.parse(json);
}

/** Same-origin check for cookie-authenticated, state-changing requests (CSRF defence-in-depth). */
function assertSameOrigin(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  if (!origin) return; // non-browser clients; SameSite=Strict cookie still required
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    const o = new URL(origin);
    if (o.host !== host && o.origin !== env.appUrl) throw new HttpError(403, "Cross-origin request blocked");
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(403, "Invalid origin");
  }
}

type Ctx<P> = { params: Promise<P> };

/** Wrap an admin route: DB connect + auth + RBAC + CSRF + error handling. */
export function adminRoute<P = Record<string, string>>(
  module: Module | ((p: P) => Module),
  action: Action,
  fn: (req: Request, ctx: { params: P; session: AdminSession }) => Promise<Response>,
) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      assertSameOrigin(req);
      await connectDB();
      const session = await getSession();
      if (!session) throw new HttpError(401, "Authentication required");
      const params = (await ctx?.params) ?? ({} as P);
      const mod = typeof module === "function" ? module(params) : module;
      if (!can(session.role, mod, action)) throw new HttpError(403, "You do not have permission for this action");
      return await fn(req, { params, session });
    } catch (e) {
      return handleError(e);
    }
  };
}

/** Wrap a public route: DB connect + rate limit + error handling. */
export function publicRoute<P = Record<string, string>>(
  opts: { limit?: number; windowMs?: number; name: string; db?: boolean },
  fn: (req: Request, ctx: { params: P; ip: string }) => Promise<Response>,
) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      const ip = clientIp(req);
      if (req.method !== "GET") assertSameOrigin(req);
      const rl = rateLimit(`${opts.name}:${ip}`, opts.limit ?? 10, opts.windowMs ?? 60_000);
      if (!rl.ok) return fail(429, "Too many requests. Please wait a moment and try again.");
      if (opts.db !== false) await connectDB();
      const params = (await ctx?.params) ?? ({} as P);
      return await fn(req, { params, ip });
    } catch (e) {
      return handleError(e);
    }
  };
}
