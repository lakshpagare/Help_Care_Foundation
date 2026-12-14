"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, ExternalLink, X } from "lucide-react";
import { LogoMark } from "@/components/ui/Logo";
import { AdminIcon } from "./AdminIcon";
import type { AdminNavItem } from "@/features/admin/nav";
import { cn } from "@/lib/utils";

export function AdminSidebar({ nav, mobileOpen, onClose, collapsed, onToggle }: { nav: AdminNavItem[]; mobileOpen: boolean; onClose: () => void; collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const groups = [...new Set(nav.map((n) => n.group))];
  const body = (isMobile: boolean) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between gap-2 border-b border-white/10 px-4">
        <Link href="/admin/dashboard" className="flex min-w-0 items-center gap-2.5">
          <LogoMark className="h-9 w-9 shrink-0" />
          {(!collapsed || isMobile) && <span className="truncate font-display text-[15px] font-semibold text-white">Help Care Admin</span>}
        </Link>
        {isMobile ? (
          <button onClick={onClose} aria-label="Close menu" className="grid h-9 w-9 place-items-center rounded-lg text-white/70 hover:bg-white/10"><X className="h-5 w-5" /></button>
        ) : (
          <button onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className={cn("hidden h-8 w-8 place-items-center rounded-lg text-white/60 hover:bg-white/10 lg:grid", collapsed && "rotate-180")}><ChevronsLeft className="h-4 w-4" /></button>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin">
        {groups.map((g) => (
          <div key={g} className="mb-4">
            {(!collapsed || isMobile) && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/40">{g}</p>}
            <ul className="space-y-0.5">
              {nav.filter((n) => n.group === g).map((n) => {
                const active = pathname === n.href || pathname?.startsWith(n.href + "/");
                return (
                  <li key={n.href}>
                    <Link href={n.href} onClick={isMobile ? onClose : undefined} title={collapsed ? n.label : undefined} aria-current={active ? "page" : undefined}
                      className={cn("flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition", active ? "bg-white text-forest shadow-soft" : "text-white/75 hover:bg-white/10 hover:text-white", collapsed && !isMobile && "justify-center px-0")}>
                      <AdminIcon name={n.icon} className={cn("h-[18px] w-[18px] shrink-0", active && "text-leaf")} />
                      {(!collapsed || isMobile) && <span className="truncate">{n.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link href="/en" target="_blank" className={cn("flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm text-white/70 hover:bg-white/10", collapsed && !isMobile && "justify-center")}>
          <ExternalLink className="h-4 w-4" />{(!collapsed || isMobile) && "View website"}
        </Link>
      </div>
    </div>
  );
  return (
    <>
      <aside className={cn("sticky top-0 hidden h-svh shrink-0 bg-forest-900 transition-[width] duration-300 lg:block", collapsed ? "w-[76px]" : "w-64")}>{body(false)}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={onClose} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-forest-900 shadow-lift animate-fade-up" role="dialog" aria-modal="true">{body(true)}</aside>
        </div>
      )}
    </>
  );
}
