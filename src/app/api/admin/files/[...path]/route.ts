import { readFile } from "node:fs/promises";
import path from "node:path";
import { adminRoute, HttpError } from "@/lib/api";

const TYPES: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" };

/** Serves privately stored documents (dev fallback storage) to authorised admins only. */
const moduleFor = (p: { path: string[] }) => (p.path[0] === "invoices" ? "expenses" : p.path[0] === "assistance" ? "assistance" : "beneficiaries");

export const GET = adminRoute<{ path: string[] }>(moduleFor, "read", async (_req, { params }) => {
  const rel = params.path.join("/");
  if (!/^[a-z0-9/_-]+\/[a-z0-9-]+\.(pdf|jpg|png|webp|avif)$/i.test(rel) || rel.includes("..")) throw new HttpError(400, "Invalid path");
  const root = path.join(process.cwd(), "storage", "private");
  const full = path.join(root, rel);
  if (!full.startsWith(root + path.sep)) throw new HttpError(400, "Invalid path");
  const buf = await readFile(full).catch(() => null);
  if (!buf) throw new HttpError(404, "File not found");
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": TYPES[rel.split(".").pop()!.toLowerCase()], "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
});
