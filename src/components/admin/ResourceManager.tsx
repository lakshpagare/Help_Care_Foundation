"use client";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { getResource, type QuickAction } from "@/features/admin/resources";
import { api } from "@/hooks/useApi";
import { DataTable } from "./DataTable";
import { FormModal } from "./FormModal";
import { AdminPagination, ConfirmDialog, FilterPanel, ReportExporter, SearchBar, Toast } from "./ui";
import { cn } from "@/lib/utils";

type Row = Record<string, unknown>;
type ListData = { items: Row[]; total: number; page: number; pages: number };

const TONES: Record<NonNullable<QuickAction["tone"]>, string> = {
  green: "bg-leaf-50 text-forest ring-leaf/20 hover:bg-leaf-100",
  red: "bg-red-50 text-red-700 ring-red-200 hover:bg-red-100",
  gold: "bg-gold-100 text-amber-900 ring-gold/30 hover:bg-gold/30",
};

/**
 * Generic, config-driven CRUD screen: search, filters, pagination, create/edit modal,
 * delete confirmation, quick status actions and CSV export — for any registered resource.
 */
export function ResourceManager({ resource, canWrite, canDelete, extraActions, fixedFilter, toolbar, onChanged }: {
  resource: string; canWrite: boolean; canDelete: boolean; extraActions?: (row: Row) => ReactNode;
  fixedFilter?: Record<string, string>; toolbar?: ReactNode; onChanged?: () => void;
}) {
  const def = getResource(resource)!;
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [filters, setFilters] = useState<Record<string, string>>(() => Object.fromEntries((def.filters ?? []).map((f) => [f.name, sp.get(f.name) ?? ""])));
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListData | null>(null);
  const [editing, setEditing] = useState<string | null | undefined>(undefined); // undefined=closed, null=create
  const [confirm, setConfirm] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ m: string; t: "success" | "error" } | null>(null);
  const [debouncedQ, setDebouncedQ] = useState(q);

  useEffect(() => { const t = setTimeout(() => setDebouncedQ(q), 300); return () => clearTimeout(t); }, [q]);

  const params = new URLSearchParams(Object.entries({ ...filters, ...fixedFilter, q: debouncedQ, page: String(page) }).filter(([, v]) => v) as [string, string][]);
  const qs = params.toString();

  const load = useCallback(async () => {
    const r = await api<ListData>(`/api/admin/${resource}?${qs}`);
    if (r.ok) setData(r.data);
    else setToast({ m: r.error, t: "error" });
  }, [resource, qs]);

  useEffect(() => {
    let alive = true;
    api<ListData>(`/api/admin/${resource}?${qs}`).then((r) => {
      if (!alive) return;
      if (r.ok) setData(r.data);
      else setToast({ m: r.error, t: "error" });
    });
    return () => { alive = false; };
  }, [resource, qs]);

  // keep filters shareable in the URL (without the tab param being lost)
  useEffect(() => {
    const u = new URLSearchParams(sp.toString());
    for (const f of def.filters ?? []) { if (filters[f.name]) u.set(f.name, filters[f.name]); else u.delete(f.name); }
    if (debouncedQ) u.set("q", debouncedQ); else u.delete("q");
    const next = `${pathname}?${u}`;
    if (next !== `${pathname}?${sp}`) router.replace(next, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, debouncedQ]);

  const quick = async (row: Row, a: QuickAction) => {
    const r = await api(`/api/admin/${resource}/${row._id}`, { method: "PATCH", json: a.patch });
    setToast(r.ok ? { m: `${a.label} — done`, t: "success" } : { m: r.error, t: "error" });
    if (r.ok) { load(); onChanged?.(); }
  };

  const doDelete = async () => {
    if (!confirm) return;
    setBusy(true);
    const r = await api(`/api/admin/${resource}/${confirm._id}`, { method: "DELETE" });
    setBusy(false);
    setConfirm(null);
    setToast(r.ok ? { m: `${def.singular} deleted`, t: "success" } : { m: r.error, t: "error" });
    if (r.ok) { load(); onChanged?.(); }
  };

  const allowEdit = canWrite && def.canEdit !== false;
  const allowDelete = canDelete && def.canDelete !== false;
  const allowCreate = canWrite && def.canCreate !== false;

  const actions = (row: Row) => (
    <>
      {canWrite && def.quickActions?.filter((a) => !a.when || Object.entries(a.when).every(([k, v]) => row[k] === v)).map((a) => (
        <button key={a.label} onClick={() => quick(row, a)} className={cn("min-h-8 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold ring-1", TONES[a.tone ?? "green"])}>{a.label}</button>
      ))}
      {extraActions?.(row)}
      {def.publicLink && row.slug ? <a href={def.publicLink(row) ?? "#"} target="_blank" rel="noopener noreferrer" title="View on website" aria-label="View on website" className="grid h-8 w-8 place-items-center rounded-lg text-muted ring-1 ring-line hover:bg-cream"><ExternalLink className="h-4 w-4" /></a> : null}
      {(allowEdit || def.fields.some((f) => f.readOnly)) && def.fields.length > 0 && <button onClick={() => setEditing(String(row._id))} title={allowEdit ? "Edit" : "View"} aria-label={allowEdit ? "Edit" : "View"} className="grid h-8 w-8 place-items-center rounded-lg text-forest ring-1 ring-line hover:bg-cream"><Pencil className="h-4 w-4" /></button>}
      {allowDelete && <button onClick={() => setConfirm(row)} title="Delete" aria-label="Delete" className="grid h-8 w-8 place-items-center rounded-lg text-red-600 ring-1 ring-line hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>}
    </>
  );

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchBar value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={`Search ${def.label.toLowerCase()}…`} />
          <FilterPanel filters={def.filters ?? []} values={filters} onChange={(n, v) => { setFilters((f) => ({ ...f, [n]: v })); setPage(1); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          {toolbar}
          {def.exportable && <ReportExporter href={`/api/admin/${resource}/export?${new URLSearchParams(Object.entries({ ...filters, ...fixedFilter, q: debouncedQ }).filter(([, v]) => v) as [string, string][])}`} />}
          {allowCreate && <button onClick={() => setEditing(null)} className="btn-primary min-h-10 px-4"><Plus className="h-4 w-4" />New {def.singular.toLowerCase()}</button>}
        </div>
      </div>
      <DataTable columns={def.columns} rows={data?.items ?? []} loading={!data} actions={def.fields.length || canWrite ? actions : undefined} onRowClick={def.fields.length ? (r) => setEditing(String(r._id)) : undefined} />
      {data && data.total > 0 && <AdminPagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}

      {editing !== undefined && <FormModal key={editing ?? "new"} def={def} id={editing} open onClose={() => setEditing(undefined)} onSaved={(m) => { setEditing(undefined); setToast({ m, t: "success" }); load(); onChanged?.(); }} />}
      <ConfirmDialog open={!!confirm} busy={busy} title={`Delete ${def.singular.toLowerCase()}?`} message="This cannot be undone. The action will be recorded in the audit log." confirmLabel="Delete" onConfirm={doDelete} onCancel={() => setConfirm(null)} />
      {toast && <Toast message={toast.m} tone={toast.t} onDone={() => setToast(null)} />}
    </div>
  );
}
