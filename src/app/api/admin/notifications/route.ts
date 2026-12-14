import { adminRoute, ok } from "@/lib/api";
import { can, MODULES } from "@/lib/permissions";
import { Notification } from "@/models";

export const GET = adminRoute("dashboard", "read", async (_req, { session }) => {
  const modules = MODULES.filter((m) => can(session.role, m, "read"));
  const items = await Notification.find({ module: { $in: modules } }).sort({ createdAt: -1 }).limit(20).lean();
  return ok(items.map((n) => ({ id: String(n._id), title: n.title, message: n.message, link: n.link, createdAt: n.createdAt, read: ((n.readBy || []) as unknown[]).some((u) => String(u) === session.sub) })));
});

/** Mark all visible notifications as read. */
export const POST = adminRoute("dashboard", "read", async (_req, { session }) => {
  const modules = MODULES.filter((m) => can(session.role, m, "read"));
  await Notification.updateMany({ module: { $in: modules } }, { $addToSet: { readBy: session.sub } });
  return ok({ done: true });
});
