import { deleteHandler, updateHandler } from "@/features/admin/handlers";
import { publicRoute, ok, HttpError } from "@/lib/api";
import { getPublicEvent } from "@/services/public-data";

export const GET = publicRoute<{ id: string }>({ name: "event-get", limit: 60 }, async (_req, { params }) => {
  const e = await getPublicEvent(params.id);
  if (!e) throw new HttpError(404, "Event not found");
  return ok(e);
});
export const PUT = updateHandler("events");
export const DELETE = deleteHandler("events");
