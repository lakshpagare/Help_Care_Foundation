import { HttpError, ok, publicRoute } from "@/lib/api";
import { storeUpload } from "@/services/uploads";

/** Public: supporting documents for help requests. Strictly rate-limited, stored privately. */
export const POST = publicRoute({ name: "public-upload", limit: 6, windowMs: 10 * 60_000, db: false }, async (req) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "No file provided");
  const r = await storeUpload(file, "document", "help-requests", { privateDoc: true });
  return ok({ url: r.url });
});
