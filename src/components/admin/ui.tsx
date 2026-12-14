"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { AlertTriangle, ChevronLeft, ChevronRight, Download, Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ── SearchBar ── */
export function SearchBar({ value, onChange, placeholder = "Search…" }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative w-full sm:max-w-xs">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="input min-h-10 py-2 pl-9 text-sm" />
    </div>
  );
}

/* ── FilterPanel ── */
export function FilterPanel({ filters, values, onChange }: { filters: { name: string; label: string; options: readonly { value: string; label: string }[] }[]; values: Record<string, string>; onChange: (name: string, v: string) => void }) {
  if (!filters.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((f) => (
        <select key={f.name} value={values[f.name] ?? ""} onChange={(e) => onChange(f.name, e.target.value)} aria-label={f.label}
          className={cn("min-h-10 rounded-xl border border-line bg-white px-3 text-sm focus:border-leaf focus:outline-none", values[f.name] && "border-leaf bg-leaf-50 font-medium text-forest")}>
          <option value="">{f.label}: All</option>
          {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ))}
    </div>
  );
}

/* ── Pagination ── */
export function AdminPagination({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (p: number) => void }) {
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm sm:flex-row">
      <span className="text-muted">{total.toLocaleString("en-IN")} record{total === 1 ? "" : "s"} · page {page} of {pages}</span>
      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-3 ring-1 ring-line hover:bg-cream disabled:opacity-40"><ChevronLeft className="h-4 w-4" />Prev</button>
        <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-3 ring-1 ring-line hover:bg-cream disabled:opacity-40">Next<ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

/* ── Modal / FormModal shell ── */
export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    ref.current?.querySelector<HTMLElement>("input,select,textarea,button")?.focus();
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-forest-900/50 backdrop-blur-sm" onClick={onClose} />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={cn("relative flex max-h-[94svh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift sm:rounded-3xl animate-fade-up", wide ? "sm:max-w-4xl" : "sm:max-w-lg")}>
        <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
          <h2 className="font-display text-xl font-semibold text-forest">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="flex flex-col-reverse gap-2 border-t border-line bg-cream/40 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}

/* ── ConfirmDialog ── */
export function ConfirmDialog({ open, title, message, confirmLabel = "Confirm", tone = "danger", busy, onConfirm, onCancel }: {
  open: boolean; title: string; message: string; confirmLabel?: string; tone?: "danger" | "default"; busy?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} footer={<>
      <button onClick={onCancel} className="btn-outline">Cancel</button>
      <button onClick={onConfirm} disabled={busy} className={cn("btn", tone === "danger" ? "bg-red-600 text-white hover:bg-red-700" : "bg-forest text-white")}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{confirmLabel}</button>
    </>}>
      <div className="flex gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red-50 text-red-600"><AlertTriangle className="h-5 w-5" /></span><p className="pt-2 text-ink/80">{message}</p></div>
    </Modal>
  );
}

/* ── ReportExporter ── */
export function ReportExporter({ href, label = "Export CSV" }: { href: string; label?: string }) {
  return <a href={href} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-forest ring-1 ring-line hover:bg-cream"><Download className="h-4 w-4" />{label}</a>;
}

/* ── Badge ── */
const TONE: Record<string, string> = {
  paid: "bg-leaf-100 text-forest", approved: "bg-leaf-100 text-forest", completed: "bg-leaf-100 text-forest", verified: "bg-leaf-100 text-forest", active: "bg-leaf-100 text-forest", attended: "bg-leaf-100 text-forest", ongoing: "bg-leaf-100 text-forest", scheduled: "bg-leaf-100 text-forest", replied: "bg-leaf-100 text-forest",
  pending: "bg-gold-100 text-amber-900", created: "bg-gold-100 text-amber-900", new: "bg-gold-100 text-amber-900", "under-review": "bg-gold-100 text-amber-900", "in-progress": "bg-sky-100 text-sky-800", upcoming: "bg-sky-100 text-sky-800", registered: "bg-sky-100 text-sky-800",
  failed: "bg-red-100 text-red-800", rejected: "bg-red-100 text-red-800", cancelled: "bg-red-100 text-red-800", refunded: "bg-purple-100 text-purple-800",
};
export function Badge({ value }: { value: string }) {
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize", TONE[value] ?? "bg-gray-100 text-gray-700")}>{String(value).replace(/-/g, " ")}</span>;
}

/* ── Tabs ── */
export function Tabs({ tabs, active, onChange }: { tabs: { key: string; label: string }[]; active: string; onChange: (k: string) => void }) {
  return (
    <div className="-mx-1 mb-6 flex gap-1 overflow-x-auto px-1" role="tablist">
      {tabs.map((t) => (
        <button key={t.key} role="tab" aria-selected={active === t.key} onClick={() => onChange(t.key)}
          className={cn("shrink-0 rounded-xl px-4 py-2 text-sm font-semibold transition", active === t.key ? "bg-forest text-white shadow-soft" : "bg-white text-ink/70 ring-1 ring-line hover:text-forest")}>{t.label}</button>
      ))}
    </div>
  );
}

export function PageTitle({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="font-display text-2xl font-semibold text-forest sm:text-3xl">{title}</h1>{description && <p className="mt-1 text-sm text-muted">{description}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Toast({ message, tone = "success", onDone }: { message: string; tone?: "success" | "error"; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3500); return () => clearTimeout(t); }, [onDone]);
  return <div role="status" className={cn("fixed bottom-5 left-1/2 z-[80] -translate-x-1/2 rounded-full px-5 py-3 text-sm font-medium text-white shadow-lift animate-fade-up", tone === "success" ? "bg-forest" : "bg-red-600")}>{message}</div>;
}
