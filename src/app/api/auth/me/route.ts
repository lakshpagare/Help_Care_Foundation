import { fail, ok } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { ROLE_PERMISSIONS, type RoleKey } from "@/lib/permissions";

export async function GET() {
  const s = await getSession();
  if (!s) return fail(401, "Not signed in");
  return ok({ id: s.sub, name: s.name, email: s.email, role: s.role, permissions: ROLE_PERMISSIONS[s.role as RoleKey] ?? {} });
}
