import { Suspense } from "react";
import { requirePageAccess } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { PageTitle } from "@/components/admin/ui";
import { TabbedResources } from "@/components/admin/TabbedResources";

export const metadata = { title: "Events" };

export default async function Page() {
  const s = await requirePageAccess("events");
  const w = can(s.role, "events", "write");
  const d = can(s.role, "events", "delete");
  return (
    <>
      <PageTitle title="Events" description="Create events, open/close registration and manage attendee registrations." />
      <Suspense><TabbedResources tabs={[
        { key: "events", label: "Events", resource: "events", canWrite: w, canDelete: d },
        { key: "registrations", label: "Registrations", resource: "registrations", canWrite: w, canDelete: d },
      ]} /></Suspense>
    </>
  );
}
