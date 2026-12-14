/** Role-based access control. Shared by server checks and the admin UI (to hide links). */
export const ROLES = [
  "super_admin",
  "admin",
  "manager",
  "accountant",
  "volunteer_manager",
  "content_manager",
] as const;
export type RoleKey = (typeof ROLES)[number];

export const ROLE_LABELS: Record<RoleKey, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  manager: "Manager",
  accountant: "Accountant",
  volunteer_manager: "Volunteer Manager",
  content_manager: "Content Manager",
};

export const MODULES = [
  "dashboard",
  "projects",
  "categories",
  "donations",
  "beneficiaries",
  "assistance",
  "volunteers",
  "events",
  "gallery",
  "campaigns",
  "expenses",
  "reports",
  "pages",
  "translations",
  "users",
  "settings",
  "messages",
  "audit",
] as const;
export type Module = (typeof MODULES)[number];
export type Action = "read" | "write" | "delete";

type Grants = Partial<Record<Module, Action[]>>;
const RWD: Action[] = ["read", "write", "delete"];
const RW: Action[] = ["read", "write"];
const R: Action[] = ["read"];

const all = (a: Action[]) => Object.fromEntries(MODULES.map((m) => [m, a])) as Grants;

export const ROLE_PERMISSIONS: Record<RoleKey, Grants> = {
  super_admin: all(RWD),
  admin: { ...all(RWD), users: R, audit: R },
  manager: {
    dashboard: R, projects: RWD, categories: RW, beneficiaries: RW, assistance: RWD,
    volunteers: RW, events: RWD, gallery: RW, campaigns: RW, expenses: R, reports: R,
    donations: R, messages: RW,
  },
  accountant: {
    dashboard: R, donations: RW, expenses: RWD, reports: R, projects: R, campaigns: R, assistance: R,
  },
  volunteer_manager: { dashboard: R, volunteers: RWD, events: RW, reports: R, messages: R },
  content_manager: {
    dashboard: R, pages: RW, translations: RWD, gallery: RWD, categories: RW, projects: RW,
    events: RW, campaigns: RW, messages: R,
  },
};

export function can(role: string | undefined, module: Module, action: Action = "read") {
  if (!role) return false;
  const grants = ROLE_PERMISSIONS[role as RoleKey];
  return !!grants?.[module]?.includes(action);
}
