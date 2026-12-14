import { deleteHandler, updateHandler } from "@/features/admin/handlers";
import { publicRoute, ok, HttpError } from "@/lib/api";
import { getPublicProject } from "@/services/public-data";

/** Public: published project by id or slug. */
export const GET = publicRoute<{ id: string }>({ name: "project-get", limit: 60 }, async (_req, { params }) => {
  const p = await getPublicProject(params.id);
  if (!p) throw new HttpError(404, "Project not found");
  return ok(p);
});
export const PUT = updateHandler("projects");
export const DELETE = deleteHandler("projects");
