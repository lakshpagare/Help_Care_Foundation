import "server-only";
import { AuditLog, Notification } from "@/models";
import type { AdminSession } from "@/lib/auth";

export async function audit(
  session: Pick<AdminSession, "sub" | "email"> | null,
  action: string,
  module: string,
  targetId?: string,
  summary?: string,
  ip?: string,
) {
  try {
    await AuditLog.create({ user: session?.sub, userEmail: session?.email, action, module, targetId, summary, ip });
  } catch (e) {
    console.error("[audit] failed", (e as Error).message);
  }
}

export async function notify(n: { type: string; title: string; message?: string; link?: string; module: string }) {
  try {
    await Notification.create(n);
  } catch (e) {
    console.error("[notify] failed", (e as Error).message);
  }
}
