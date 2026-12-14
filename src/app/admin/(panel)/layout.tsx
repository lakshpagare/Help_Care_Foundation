import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { ADMIN_NAV } from "@/features/admin/nav";
import { can, ROLE_LABELS, type RoleKey } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/admin/login");
  const nav = ADMIN_NAV.filter((n) => can(s.role, n.module, "read"));
  return (
    <AdminShell nav={nav} user={{ name: s.name, email: s.email, role: ROLE_LABELS[s.role as RoleKey] ?? s.role }}>
      {children}
    </AdminShell>
  );
}
