import { createHandler } from "@/features/admin/handlers";
import { ok, publicRoute } from "@/lib/api";
import { getGallery } from "@/services/public-data";

export const GET = publicRoute({ name: "gallery", limit: 60, db: false }, async (req) => {
  const sp = new URL(req.url).searchParams;
  return ok(await getGallery({ category: sp.get("category") || undefined, type: sp.get("type") || undefined, project: sp.get("project") || undefined, event: sp.get("event") || undefined, page: Number(sp.get("page")) || 1 }));
});
export const POST = createHandler("gallery");
