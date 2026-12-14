import { adminRoute, ok, parseBody } from "@/lib/api";
import { OrganizationSettings } from "@/models";
import { settingsSchema } from "@/validations/admin";
import { getSettings } from "@/services/settings";
import { audit } from "@/services/audit";
import { revalidatePath } from "next/cache";

export const GET = adminRoute("settings", "read", async () => ok(await getSettings()));

export const PUT = adminRoute("settings", "write", async (req, { session }) => {
  const input = await parseBody(req, settingsSchema);
  await OrganizationSettings.updateOne({ key: "main" }, { $set: input }, { upsert: true, runValidators: true });
  await audit(session, "update", "settings", "main", "Organisation settings updated");
  revalidatePath("/", "layout");
  return ok({ saved: true });
});
