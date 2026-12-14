import { Suspense } from "react";
import { requirePageAccess } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { PageTitle } from "@/components/admin/ui";
import { TabbedResources } from "@/components/admin/TabbedResources";

export const metadata = { title: "Assistance" };

export default async function Page() {
  const s = await requirePageAccess("assistance");
  const tabs = [
    { key: "records", label: "Assistance records", resource: "assistance", canWrite: can(s.role, "assistance", "write"), canDelete: can(s.role, "assistance", "delete") },
    ...(can(s.role, "beneficiaries", "read") ? [{ key: "requests", label: "Help requests (public form)", resource: "help-requests", canWrite: can(s.role, "beneficiaries", "write"), canDelete: false }] : []),
  ];
  return (
    <>
      <PageTitle title="Assistance" description="Record help delivered and review requests from the public. Approving a request creates a private beneficiary record." />
      <Suspense><TabbedResources tabs={tabs} /></Suspense>
    </>
  );
}
