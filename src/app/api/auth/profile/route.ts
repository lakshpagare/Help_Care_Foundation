import { z } from "zod";
import { adminRoute, ok, parseBody } from "@/lib/api";
import { User } from "@/models";
import { phoneRegex } from "@/validations/public";

const schema = z.object({ name: z.string().trim().min(2).max(120), phone: z.union([z.string().regex(phoneRegex, "Invalid mobile number"), z.literal("")]).optional() });

export const PUT = adminRoute("dashboard", "read", async (req, { session }) => {
  const input = await parseBody(req, schema);
  await User.updateOne({ _id: session.sub }, { $set: { name: input.name, phone: input.phone || undefined } });
  return ok({ updated: true });
});
