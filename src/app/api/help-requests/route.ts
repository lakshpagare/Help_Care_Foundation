import { ok, parseBody, publicRoute } from "@/lib/api";
import { HelpRequest, nextId } from "@/models";
import { helpRequestSchema } from "@/validations/public";
import { notify } from "@/services/audit";
import { notifyAdminByEmail } from "@/services/email";

/** Public: request assistance. Stored privately; only reference ID is returned. */
export const POST = publicRoute({ name: "help-request", limit: 3, windowMs: 10 * 60_000 }, async (req) => {
  const input = await parseBody(req, helpRequestSchema);
  const docs = input.documents.filter((d) => d.startsWith("/api/admin/files/") || d.startsWith("https://res.cloudinary.com/"));
  const r = await HelpRequest.create({ ...input, documents: docs, email: input.email || undefined, requestId: await nextId("REQ", { yearly: true }) });
  await notify({ type: "help-request", title: "New help request", message: `${input.category} · ${input.city}`, link: "/admin/assistance?tab=requests", module: "beneficiaries" });
  await notifyAdminByEmail("New help request", [`Reference: ${r.requestId}`, `Category: ${input.category}`, `City: ${input.city}`, "Details are available in the admin dashboard (private)."]);
  return ok({ requestId: r.requestId }, { status: 201 });
});
