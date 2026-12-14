import { ok, parseBody, publicRoute } from "@/lib/api";
import { ContactMessage } from "@/models";
import { contactSchema } from "@/validations/public";
import { notify } from "@/services/audit";
import { notifyAdminByEmail } from "@/services/email";

export const POST = publicRoute({ name: "contact", limit: 4, windowMs: 10 * 60_000 }, async (req) => {
  const { website, ...input } = await parseBody(req, contactSchema);
  if (website) return ok({ received: true }); // honeypot: silently drop bots
  await ContactMessage.create(input);
  await notify({ type: "contact", title: `Message: ${input.subject}`, message: input.name, link: "/admin/settings?tab=messages", module: "messages" });
  await notifyAdminByEmail(`Contact form: ${input.subject}`, [`From: ${input.name} <${input.email}> ${input.phone ?? ""}`, input.message]);
  return ok({ received: true }, { status: 201 });
});
