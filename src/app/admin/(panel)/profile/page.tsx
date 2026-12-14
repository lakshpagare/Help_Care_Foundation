import { requirePageAccess } from "@/lib/auth";
import { User } from "@/models";
import { ROLE_LABELS, type RoleKey } from "@/lib/permissions";
import { PageTitle } from "@/components/admin/ui";
import { ProfileForms } from "@/components/admin/ProfileForms";

export const metadata = { title: "My profile" };

export default async function Page() {
  const s = await requirePageAccess("dashboard");
  const u = await User.findById(s.sub).select("name email phone role lastLoginAt").lean<{ name: string; email: string; phone?: string; role: string; lastLoginAt?: Date }>();
  return (
    <>
      <PageTitle title="My profile" description={`${u?.email} · ${ROLE_LABELS[(u?.role ?? "") as RoleKey] ?? u?.role}${u?.lastLoginAt ? ` · last sign-in ${new Date(u.lastLoginAt).toLocaleString("en-IN")}` : ""}`} />
      <ProfileForms name={u?.name ?? ""} phone={u?.phone ?? ""} />
    </>
  );
}
