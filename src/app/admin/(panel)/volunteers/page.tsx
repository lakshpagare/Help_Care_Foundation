import { Suspense } from "react";
import { requirePageAccess } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { PageTitle } from "@/components/admin/ui";
import { TabbedResources } from "@/components/admin/TabbedResources";

export const metadata = { title: "Volunteers" };

export default async function Page() {
  const s = await requirePageAccess("volunteers");
  const w = can(s.role, "volunteers", "write");
  const d = can(s.role, "volunteers", "delete");
  return (
    <>
      <PageTitle title="Volunteers" description="Approve applications (creates a volunteer profile and emails the applicant), assign events and track participation." />
      <Suspense><TabbedResources tabs={[
        { key: "applications", label: "Applications", resource: "applications", canWrite: w, canDelete: d },
        { key: "volunteers", label: "Volunteers", resource: "volunteers", canWrite: w, canDelete: d },
      ]} /></Suspense>
    </>
  );
}
