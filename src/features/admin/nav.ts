import type { Module } from "@/lib/permissions";

export type AdminNavItem = { href: string; label: string; icon: string; module: Module; group: string };

export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "LayoutDashboard", module: "dashboard", group: "Overview" },
  { href: "/admin/donations", label: "Donations", icon: "HandCoins", module: "donations", group: "Finance" },
  { href: "/admin/campaigns", label: "Campaigns", icon: "Megaphone", module: "campaigns", group: "Finance" },
  { href: "/admin/expenses", label: "Expenses", icon: "Receipt", module: "expenses", group: "Finance" },
  { href: "/admin/reports", label: "Reports", icon: "BarChart3", module: "reports", group: "Finance" },
  { href: "/admin/projects", label: "Projects", icon: "FolderKanban", module: "projects", group: "Programmes" },
  { href: "/admin/categories", label: "Seva Categories", icon: "Layers", module: "categories", group: "Programmes" },
  { href: "/admin/beneficiaries", label: "Beneficiaries", icon: "Users", module: "beneficiaries", group: "Programmes" },
  { href: "/admin/assistance", label: "Assistance", icon: "HeartHandshake", module: "assistance", group: "Programmes" },
  { href: "/admin/volunteers", label: "Volunteers", icon: "HandHeart", module: "volunteers", group: "Community" },
  { href: "/admin/events", label: "Events", icon: "CalendarDays", module: "events", group: "Community" },
  { href: "/admin/gallery", label: "Gallery", icon: "Images", module: "gallery", group: "Content" },
  { href: "/admin/pages", label: "Website Pages", icon: "PanelsTopLeft", module: "pages", group: "Content" },
  { href: "/admin/translations", label: "Translations", icon: "Languages", module: "translations", group: "Content" },
  { href: "/admin/users", label: "Users & Roles", icon: "ShieldCheck", module: "users", group: "System" },
  { href: "/admin/settings", label: "Settings", icon: "Settings", module: "settings", group: "System" },
];
