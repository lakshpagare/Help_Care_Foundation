import "server-only";
import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { env, features } from "@/lib/env";
import { HttpError } from "@/lib/api";

export const UPLOAD_RULES = {
  image: { types: ["image/jpeg", "image/png", "image/webp", "image/avif"], maxBytes: 8 * 1024 * 1024 },
  video: { types: ["video/mp4", "video/webm", "video/quicktime"], maxBytes: 80 * 1024 * 1024 },
  document: { types: ["application/pdf", "image/jpeg", "image/png", "image/webp"], maxBytes: 8 * 1024 * 1024 },
} as const;
export type UploadKind = keyof typeof UPLOAD_RULES;

/** Magic-byte sniffing so a renamed file can't masquerade as an image/PDF. */
function sniff(buf: Buffer): string | null {
  const h = buf.subarray(0, 16);
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return "image/jpeg";
  if (h.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (h.toString("ascii", 0, 4) === "RIFF" && h.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (h.toString("ascii", 4, 12) === "ftypavif") return "image/avif";
  if (h.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  if (h.toString("ascii", 4, 8) === "ftyp") return h.toString("ascii", 8, 10) === "qt" ? "video/quicktime" : "video/mp4";
  if (h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3) return "video/webm";
  return null;
}

const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif",
  "application/pdf": "pdf", "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov",
};

export async function storeUpload(file: File, kind: UploadKind, folder: string, opts: { privateDoc?: boolean } = {}) {
  const rules = UPLOAD_RULES[kind];
  if (file.size > rules.maxBytes) throw new HttpError(413, `File too large (max ${Math.round(rules.maxBytes / 1048576)} MB)`);
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !(rules.types as readonly string[]).includes(type)) throw new HttpError(415, "Unsupported or invalid file type");

  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, "").slice(0, 60) || "misc";

  if (features.cloudinary()) {
    const ts = Math.floor(Date.now() / 1000);
    const cfFolder = `help-care-foundation/${safeFolder}`;
    const resourceType = type.startsWith("video/") ? "video" : type === "application/pdf" ? "raw" : "image";
    const deliveryType = opts.privateDoc ? "authenticated" : "upload";
    const toSign = `folder=${cfFolder}&timestamp=${ts}&type=${deliveryType}${env.cloudinary.apiSecret}`;
    const signature = crypto.createHash("sha1").update(toSign).digest("hex");
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(buf)], { type }));
    form.append("api_key", env.cloudinary.apiKey);
    form.append("timestamp", String(ts));
    form.append("folder", cfFolder);
    form.append("type", deliveryType);
    form.append("signature", signature);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/${resourceType}/upload`, { method: "POST", body: form });
    if (!res.ok) {
      console.error("[cloudinary] upload failed", res.status, await res.text().catch(() => ""));
      throw new HttpError(502, "Upload service error");
    }
    const j = (await res.json()) as { secure_url: string; width?: number; height?: number; resource_type: string };
    return { url: j.secure_url, width: j.width, height: j.height, type: j.resource_type === "video" ? "video" : "image" };
  }

  // Development fallback: write to /public/uploads. Disabled in production (ephemeral FS, no CDN).
  if (env.isProd) throw new HttpError(503, "Uploads are not configured. Add Cloudinary credentials.");
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${EXT[type]}`;
  if (opts.privateDoc) {
    // Private documents are stored OUTSIDE /public and served only via an admin-authenticated route.
    const pdir = path.join(process.cwd(), "storage", "private", safeFolder);
    await mkdir(pdir, { recursive: true });
    await writeFile(path.join(pdir, name), buf);
    return { url: `/api/admin/files/${safeFolder}/${name}`, width: undefined, height: undefined, type: "document" };
  }
  const dir = path.join(process.cwd(), "public", "uploads", safeFolder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return { url: `/uploads/${safeFolder}/${name}`, width: undefined, height: undefined, type: type.startsWith("video/") ? "video" : "image" };
}
