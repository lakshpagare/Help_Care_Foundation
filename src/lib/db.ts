import "server-only";
import mongoose from "mongoose";
import { env } from "./env";

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const g = globalThis as unknown as { __mongoose?: Cache };
const cache: Cache = g.__mongoose ?? (g.__mongoose = { conn: null, promise: null });

export class DbNotConfiguredError extends Error {
  constructor() {
    super("MONGODB_URI is not configured");
  }
}

/** Reusable, hot-reload-safe MongoDB connection. */
export async function connectDB() {
  if (!env.mongoUri) throw new DbNotConfiguredError();
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    mongoose.set("strictQuery", true);
    cache.promise = mongoose.connect(env.mongoUri, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
  }
  try {
    cache.conn = await cache.promise;
  } catch (e) {
    cache.promise = null;
    throw e;
  }
  return cache.conn;
}

/**
 * Run a public read; returns `fallback` if the DB is not configured or unreachable,
 * so public pages still render (with clearly labelled placeholder content).
 */
export async function safeQuery<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  if (!env.mongoUri) return fallback;
  try {
    await connectDB();
    return await fn();
  } catch (e) {
    console.error("[db] query failed:", (e as Error).message);
    return fallback;
  }
}

/** Plain-JSON serialization for passing lean docs to client components. */
export function serialize<T>(doc: T): T {
  return JSON.parse(JSON.stringify(doc));
}
