import { ok, parseBody, publicRoute } from "@/lib/api";
import { Subscriber } from "@/models";
import { newsletterSchema } from "@/validations/public";

export const POST = publicRoute({ name: "newsletter", limit: 5, windowMs: 10 * 60_000 }, async (req) => {
  const input = await parseBody(req, newsletterSchema);
  await Subscriber.updateOne({ email: input.email }, { $set: { active: true, locale: input.locale } }, { upsert: true });
  return ok({ subscribed: true }, { status: 201 });
});
