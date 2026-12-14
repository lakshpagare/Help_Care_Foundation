import { Suspense } from "react";
import { requirePageAccess } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { getResource } from "@/features/admin/resources";
import { PageTitle } from "./ui";
import { ResourceManager } from "./ResourceManager";

/** Server wrapper: enforces read permission and passes write/delete capability to the client manager. */
export async function ResourcePage({ resource, description }: { resource: string; description?: string }) {
  const def = getResource(resource)!;
  const s = await requirePageAccess(def.module, "read");
  return (
    <>
      <PageTitle title={def.label} description={description} />
      <Suspense fallback={<div className="card skeleton h-96" />}>
        <ResourceManager resource={resource} canWrite={can(s.role, def.module, "write")} canDelete={can(s.role, def.module, "delete")} />
      </Suspense>
    </>
  );
}
