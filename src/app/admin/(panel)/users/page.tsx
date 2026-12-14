import { Suspense } from "react";
import { requirePageAccess } from "@/lib/auth";
import { can, ROLE_LABELS, ROLE_PERMISSIONS, MODULES, type RoleKey } from "@/lib/permissions";
import { PageTitle } from "@/components/admin/ui";
import { ResourceManager } from "@/components/admin/ResourceManager";

export const metadata = { title: "Users & Roles" };

export default async function Page() {
  const s = await requirePageAccess("users");
  const isSuper = can(s.role, "users", "write");
  return (
    <>
      <PageTitle title="Users & Roles" description={isSuper ? "Only Super Admins can create accounts or change roles. Deactivating a user signs them out immediately." : "Read-only — only a Super Admin can manage accounts."} />
      <Suspense><ResourceManager resource="users" canWrite={isSuper} canDelete={false} /></Suspense>
      <section className="card mt-8 overflow-x-auto">
        <h2 className="border-b border-line px-5 py-4 font-semibold text-forest">Role permission matrix</h2>
        <table className="w-full min-w-[760px] text-xs">
          <thead className="bg-cream/60"><tr><th className="px-3 py-2 text-left">Module</th>{(Object.keys(ROLE_LABELS) as RoleKey[]).map((r) => <th key={r} className="px-3 py-2">{ROLE_LABELS[r]}</th>)}</tr></thead>
          <tbody>
            {MODULES.map((m) => (
              <tr key={m} className="border-t border-line/60">
                <td className="px-3 py-2 font-medium capitalize">{m}</td>
                {(Object.keys(ROLE_LABELS) as RoleKey[]).map((r) => {
                  const a = ROLE_PERMISSIONS[r][m] ?? [];
                  return <td key={r} className="px-3 py-2 text-center text-muted">{a.length ? a.map((x) => x[0].toUpperCase()).join(" ") : "—"}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="px-5 py-3 text-xs text-muted">R = read · W = write · D = delete</p>
      </section>
    </>
  );
}
