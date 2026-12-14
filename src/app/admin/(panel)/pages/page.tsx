import { requirePageAccess } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { PageTitle } from "@/components/admin/ui";
import { CmsEditor } from "@/components/admin/CmsEditor";
import { CMS_PAGES } from "@/features/cms/pages";

export const metadata = { title: "Website Pages" };

export default async function Page() {
  const s = await requirePageAccess("pages");
  return (
    <>
      <PageTitle title="Website Pages" description="Edit homepage hero, banners, About Us, founder profile, vision & mission and SEO in English and Marathi. Contact details, social links and footer are under Settings. Seva descriptions are under Seva Categories." />
      <CmsEditor pages={CMS_PAGES} canWrite={can(s.role, "pages", "write")} />
    </>
  );
}
