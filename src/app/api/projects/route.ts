import { createHandler } from "@/features/admin/handlers";
import { ok, publicRoute } from "@/lib/api";
import { getProjects } from "@/services/public-data";

/** Public: published projects (search, category, status, pagination). */
export const GET = publicRoute({ name: "projects", limit: 60, db: false }, async (req) => {
  const sp = new URL(req.url).searchParams;
  return ok(await getProjects({ q: sp.get("q") || undefined, category: sp.get("category") || undefined, status: sp.get("status") || undefined, page: Number(sp.get("page")) || 1 }));
});
/** Admin: create project. */
export const POST = createHandler("projects");
