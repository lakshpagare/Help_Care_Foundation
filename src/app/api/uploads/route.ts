import { adminRoute, HttpError, ok } from "@/lib/api";
import { can } from "@/lib/permissions";
import { storeUpload, type UploadKind } from "@/services/uploads";

/** Admin: upload images / videos / documents (Cloudinary, or local dev fallback). */
export const POST = adminRoute("dashboard", "read", async (req, { session }) => {
  const writable = ["projects", "gallery", "events", "pages", "categories", "expenses", "beneficiaries", "assistance", "campaigns", "settings"] as const;
  if (!writable.some((m) => can(session.role, m, "write"))) throw new HttpError(403, "Not permitted");
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No file provided");
  const kindParam = String(form.get("kind") || "image");
  const kind: UploadKind = kindParam === "video" ? "video" : kindParam === "document" ? "document" : "image";
  const folder = String(form.get("folder") || "misc");
  const privateDoc = form.get("private") === "true";
  // auto-detect video for gallery uploads
  const k: UploadKind = kind === "image" && file.type.startsWith("video/") ? "video" : kind;
  return ok(await storeUpload(file, k, folder, { privateDoc }));
});
