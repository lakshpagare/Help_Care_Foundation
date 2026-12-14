import { listHandler } from "@/features/admin/handlers";
import { HttpError, ok, parseBody, publicRoute } from "@/lib/api";
import { VolunteerApplication, nextId } from "@/models";
import { volunteerSchema } from "@/validations/public";
import { notify } from "@/services/audit";
import { sendEmail, notifyAdminByEmail } from "@/services/email";

/** Admin: volunteers list. */
export const GET = listHandler("volunteers");

/** Public: submit a volunteer application. */
export const POST = publicRoute({ name: "volunteer", limit: 4, windowMs: 10 * 60_000 }, async (req) => {
  const input = await parseBody(req, volunteerSchema);
  if (await VolunteerApplication.exists({ email: input.email, status: "pending" })) throw new HttpError(409, "validation.alreadyApplied");
  const app = await VolunteerApplication.create({ ...input, applicationId: await nextId("VAP"), ageGroup: input.ageGroup || "" });
  await notify({ type: "volunteer", title: "New volunteer application", message: `${input.name} · ${input.city}`, link: "/admin/volunteers?tab=applications", module: "volunteers" });
  await notifyAdminByEmail("New volunteer application", [`${input.name} (${input.email}, ${input.phone})`, `City: ${input.city}`, `Interests: ${input.interests.join(", ")}`]);
  await sendEmail({ to: input.email, subject: "We received your volunteer application", title: "Thank you for stepping forward", paragraphs: [`Dear ${input.name},`, `Your application ${app.applicationId} has been received. Our team will review it and contact you soon.`] });
  return ok({ applicationId: app.applicationId }, { status: 201 });
});
