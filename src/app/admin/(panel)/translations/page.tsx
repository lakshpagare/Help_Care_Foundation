import { Suspense } from "react";
import { requirePageAccess } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { PageTitle } from "@/components/admin/ui";
import { ResourceManager } from "@/components/admin/ResourceManager";
import { PublishTranslations } from "@/components/admin/PublishTranslations";

export const metadata = { title: "Translations" };

export default async function Page() {
  const s = await requirePageAccess("translations");
  return (
    <>
      <PageTitle title="Translations" description="Override any website text in English or Marathi using its key (e.g. home.heroTitle, nav.donate). Official claims must be reviewed by a human — do not paste machine translations unreviewed." actions={can(s.role, "translations", "write") ? <PublishTranslations /> : null} />
      <Suspense><ResourceManager resource="translations" canWrite={can(s.role, "translations", "write")} canDelete={can(s.role, "translations", "delete")} /></Suspense>
    </>
  );
}
