"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronRight, LogOut, Menu, Search, UserRound } from "lucide-react";
import { api } from "@/hooks/useApi";
import type { AdminNavItem } from "@/features/admin/nav";
import { cn } from "@/lib/utils";

type Note = { id: string; title: string; message?: string; link?: string; createdAt: string; read: boolean };

function useOutside(ref: React.RefObject<HTMLElement | null>, cb: () => void) {
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && cb();
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [ref, cb]);
}

export function AdminHeader({ user, nav, onMenu }: { user: { name: string; email: string; role: string }; nav: AdminNavItem[]; onMenu: () => void }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [notes, setNotes] = useState<Note[]>([]);
  const [openN, setOpenN] = useState(false);
  const [openP, setOpenP] = useState(false);
  const [q, setQ] = useState("");
  const nRef = useRef<HTMLDivElement>(null);
  const pRef = useRef<HTMLDivElement>(null);
  useOutside(nRef, () => setOpenN(false));
  useOutside(pRef, () => setOpenP(false));

  useEffect(() => {
    let alive = true;
    const load = () => api<Note[]>("/api/admin/notifications").then((r) => alive && r.ok && setNotes(r.data));
    load();
    const t = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  const unread = notes.filter((n) => !n.read).length;

  const current = nav.find((n) => pathname.startsWith(n.href));
  const crumbs = [{ label: "Admin", href: "/admin/dashboard" }, ...(current ? [{ label: current.label, href: current.href }] : [])];
  const matches = q ? nav.filter((n) => n.label.toLowerCase().includes(q.toLowerCase())) : [];

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button onClick={onMenu} className="grid h-10 w-10 place-items-center rounded-xl ring-1 ring-line lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
        <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
          <ol className="flex items-center gap-1.5 text-sm">
            {crumbs.map((c, i) => (
              <li key={c.href} className="flex items-center gap-1.5">
                {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted" />}
                <Link href={c.href} className={cn(i === crumbs.length - 1 ? "font-semibold text-forest" : "text-muted hover:text-forest")}>{c.label}</Link>
              </li>
            ))}
          </ol>
        </nav>
        <div className="relative ml-auto w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && matches[0]) { router.push(matches[0].href); setQ(""); } }}
            placeholder="Jump to module…" aria-label="Search modules" className="input min-h-10 rounded-full py-1.5 pl-9 text-sm" />
          {matches.length > 0 && (
            <ul className="absolute inset-x-0 top-12 z-50 overflow-hidden rounded-xl bg-white shadow-lift ring-1 ring-line">
              {matches.map((m) => <li key={m.href}><Link href={m.href} onClick={() => setQ("")} className="block px-4 py-2.5 text-sm hover:bg-cream">{m.label}</Link></li>)}
            </ul>
          )}
        </div>
        <div ref={nRef} className="relative">
          <button onClick={() => setOpenN(!openN)} aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`} aria-expanded={openN} className="relative grid h-10 w-10 place-items-center rounded-full ring-1 ring-line hover:bg-cream">
            <Bell className="h-[18px] w-[18px]" />
            {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-forest-900">{unread}</span>}
          </button>
          {openN && (
            <div className="absolute right-0 top-12 z-50 w-[min(92vw,360px)] overflow-hidden rounded-2xl bg-white shadow-lift ring-1 ring-line">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <span className="font-semibold text-forest">Notifications</span>
                {unread > 0 && <button className="text-xs font-semibold text-leaf" onClick={async () => { await api("/api/admin/notifications", { method: "POST" }); setNotes((n) => n.map((x) => ({ ...x, read: true }))); }}>Mark all read</button>}
              </div>
              <ul className="max-h-96 overflow-y-auto">
                {notes.length ? notes.map((n) => (
                  <li key={n.id} className={cn("border-b border-line/60 last:border-0", !n.read && "bg-leaf-50/60")}>
                    <Link href={n.link || "#"} onClick={() => setOpenN(false)} className="block px-4 py-3 hover:bg-cream">
                      <p className="text-sm font-medium text-ink">{n.title}</p>
                      {n.message && <p className="text-xs text-muted">{n.message}</p>}
                      <p className="mt-1 text-[11px] text-muted">{new Date(n.createdAt).toLocaleString("en-IN")}</p>
                    </Link>
                  </li>
                )) : <li className="px-4 py-8 text-center text-sm text-muted">You&apos;re all caught up.</li>}
              </ul>
            </div>
          )}
        </div>
        <div ref={pRef} className="relative">
          <button onClick={() => setOpenP(!openP)} aria-expanded={openP} aria-label="Profile menu" className="flex items-center gap-2 rounded-full p-1 pr-2 ring-1 ring-line hover:bg-cream sm:pr-3">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-sm font-semibold text-white">{user.name.slice(0, 1).toUpperCase()}</span>
            <span className="hidden text-left sm:block"><span className="block max-w-[140px] truncate text-sm font-semibold leading-tight">{user.name}</span><span className="block text-[11px] text-muted">{user.role}</span></span>
          </button>
          {openP && (
            <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl bg-white shadow-lift ring-1 ring-line">
              <div className="border-b border-line px-4 py-3"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-muted">{user.email}</p></div>
              <Link href="/admin/profile" onClick={() => setOpenP(false)} className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-cream"><UserRound className="h-4 w-4" />My profile</Link>
              <button onClick={logout} className="flex w-full items-center gap-2 px-4 py-3 text-sm text-red-700 hover:bg-red-50"><LogOut className="h-4 w-4" />Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
