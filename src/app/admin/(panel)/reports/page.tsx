import { requirePageAccess } from "@/lib/auth";
import { PageTitle } from "@/components/admin/ui";
import { ReportsView } from "@/components/admin/ReportsView";
import { REPORT_TYPES } from "@/services/reports";

export const metadata = { title: "Reports" };

export default async function Page() {
  await requirePageAccess("reports");
  return (
    <>
      <PageTitle title="Reports & Analytics" description="All reports use live database records. DEMO and TEST records are excluded unless you choose to include them." />
      <ReportsView types={Object.entries(REPORT_TYPES).map(([value, label]) => ({ value, label }))} />
    </>
  );
}
