import { adminRoute, HttpError, ok, parseBody } from "@/lib/api";
import { PageContent } from "@/models";
import { pageContentSchema } from "@/validations/admin";
import { audit } from "@/services/audit";
import { revalidatePath } from "next/cache";

export const GET = adminRoute<{ key: string }>("pages", "read", async (_req, { params }) => {
  const p = await PageContent.findOne({ key: params.key }).lean();
  return ok(p ? { sections: p.sections ?? {}, seo: p.seo ?? {} } : { sections: {}, seo: {} });
});

export const PUT = adminRoute<{ key: string }>("pages", "write", async (req, { params, session }) => {
  const schema = pageContentSchema(params.key);
  if (!schema) throw new HttpError(404, "Unknown page");
  const input = await parseBody(req, schema);
  await PageContent.updateOne({ key: params.key }, { $set: { sections: input.sections, seo: input.seo ?? {}, updatedBy: session.sub } }, { upsert: true });
  await audit(session, "update", "pages", params.key, `Page "${params.key}" content updated`);
  revalidatePath("/", "layout");
  return ok({ saved: true });
});
