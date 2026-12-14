import { createHandler } from "@/features/admin/handlers";
import { ok, publicRoute } from "@/lib/api";
import { getEvents } from "@/services/public-data";

export const GET = publicRoute({ name: "events", limit: 60, db: false }, async (req) => {
  const sp = new URL(req.url).searchParams;
  const when = sp.get("when") === "past" ? "past" : sp.get("when") === "upcoming" ? "upcoming" : undefined;
  return ok(await getEvents({ when, category: sp.get("category") || undefined, page: Number(sp.get("page")) || 1 }));
});
export const POST = createHandler("events");
