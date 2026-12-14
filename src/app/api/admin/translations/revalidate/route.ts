import { adminRoute, ok } from "@/lib/api";
import { revalidatePath } from "next/cache";

/** Publish translation changes to the live site. */
export const POST = adminRoute("translations", "write", async () => {
  revalidatePath("/", "layout");
  return ok({ revalidated: true });
});
