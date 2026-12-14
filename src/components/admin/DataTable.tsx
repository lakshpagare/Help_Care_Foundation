"use client";
import Image from "next/image";
import type { ReactNode } from "react";
import { Check, Minus } from "lucide-react";
import type { Column } from "@/features/admin/resources";
import { formatINR } from "@/lib/money";
import { ROLE_LABELS, type RoleKey } from "@/lib/permissions";
import { Badge } from "./ui";

type Row = Record<string, unknown>;

function relLabel(v: unknown): string {
  if (!v || typeof v !== "object") return v ? String(v) : "—";
  const o = v as Row;
  const t = (o.title ?? o.name) as { en?: string } | string | undefined;
  const base = typeof t === "object" ? t?.en ?? "" : t ?? "";
  return [base, o.beneficiaryId as string].filter(Boolean).join(" · ") || "—";
}

export function Cell({ col, row }: { col: Column; row: Row }) {
  const v = row[col.name];
  switch (col.format) {
    case "money": return <span className="font-medium tabular-nums">{typeof v === "number" ? formatINR(v) : "—"}</span>;
    case "date": return <span className="whitespace-nowrap">{v ? new Date(String(v)).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}</span>;
    case "datetime": return <span className="whitespace-nowrap">{v ? new Date(String(v)).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}</span>;
    case "badge": return v ? <Badge value={String(v)} /> : <>—</>;
    case "bool": return v ? <Check className="h-4 w-4 text-leaf" aria-label="Yes" /> : <Minus className="h-4 w-4 text-muted" aria-label="No" />;
    case "ltext": return <span className="font-medium text-ink">{(v as { en?: string })?.en || "—"}</span>;
    case "relation": return <span>{relLabel(v)}</span>;
    case "tags": return <span className="flex max-w-[220px] flex-wrap gap-1">{((v as string[]) || []).slice(0, 3).map((t) => <span key={t} className="rounded-full bg-cream px-2 py-0.5 text-[11px]">{t}</span>)}</span>;
    case "role": return <span>{ROLE_LABELS[v as RoleKey] ?? String(v ?? "")}</span>;
    case "image": {
      const src = typeof v === "string" ? v : "";
      const isImg = src && !/\.(mp4|webm|mov)$|\/video\/upload\//i.test(src);
      return <span className="relative block h-10 w-14 overflow-hidden rounded-lg bg-cream">{isImg && <Image src={src} alt="" fill sizes="56px" className="object-cover" />}</span>;
    }
    default: return <span className="line-clamp-2 max-w-[280px]">{v === undefined || v === null || v === "" ? "—" : String(v)}</span>;
  }
}

export function DataTable({ columns, rows, actions, loading, empty = "No records found.", onRowClick }: {
  columns: Column[]; rows: Row[]; actions?: (row: Row) => ReactNode; loading?: boolean; empty?: string; onRowClick?: (row: Row) => void;
}) {
  if (loading) {
    return <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton h-12" />)}</div>;
  }
  if (!rows.length) return <p className="px-4 py-16 text-center text-sm text-muted">{empty}</p>;
  const primary = columns.filter((c) => c.format !== "image");
  return (
    <>
      {/* Desktop / tablet table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-cream/50 text-xs uppercase tracking-wide text-muted">
            <tr>{columns.map((c) => <th key={c.name} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{c.label}</th>)}{actions && <th className="px-4 py-3 text-right font-semibold">Actions</th>}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={String(r._id)} className="border-b border-line/70 last:border-0 hover:bg-leaf-50/40">
                {columns.map((c) => (
                  <td key={c.name} className="px-4 py-3 align-middle">
                    {onRowClick && c === primary[0] ? <button onClick={() => onRowClick(r)} className="text-left hover:underline"><Cell col={c} row={r} /></button> : <Cell col={c} row={r} />}
                  </td>
                ))}
                {actions && <td className="px-4 py-3 text-right"><div className="flex justify-end gap-1">{actions(r)}</div></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Mobile cards */}
      <ul className="divide-y divide-line md:hidden">
        {rows.map((r) => (
          <li key={String(r._id)} className="p-4">
            <button className="block w-full text-left" onClick={() => onRowClick?.(r)}>
              <div className="mb-2 text-[15px] font-semibold"><Cell col={primary[0]} row={r} /></div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                {primary.slice(1, 7).map((c) => <div key={c.name} className="min-w-0"><dt className="text-muted">{c.label}</dt><dd className="truncate"><Cell col={c} row={r} /></dd></div>)}
              </dl>
            </button>
            {actions && <div className="mt-3 flex flex-wrap gap-1">{actions(r)}</div>}
          </li>
        ))}
      </ul>
    </>
  );
}
