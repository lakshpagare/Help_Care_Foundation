"use client";
import { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";
import { api } from "@/hooks/useApi";
import { ChartCard } from "./ChartCard";

type Report = { title: string; subtitle: string; columns: string[]; rows: (string | number)[][]; summary: [string, string][]; chart?: { label: string; value: number }[]; chartFormat?: "money" | "number" };

export function ReportsView({ types }: { types: { value: string; label: string }[] }) {
  const thisYear = new Date().getFullYear();
  const [type, setType] = useState(types[0].value);
  const [year, setYear] = useState(thisYear);
  const [demo, setDemo] = useState(false);
  const [r, setR] = useState<Report | null>(null);
  const [err, setErr] = useState("");
  const qs = `year=${year}&includeDemo=${demo}`;
  const loading = !r;

  useEffect(() => {
    let alive = true;
    api<Report>(`/api/reports/${type}?${qs}`).then((x) => {
      if (!alive) return;
      if (x.ok) { setR(x.data); setErr(""); } else setErr(x.error);
    });
    return () => { alive = false; };
  }, [type, qs]);

  const fmt = r?.chartFormat === "money" ? (n: number) => "₹" + n.toLocaleString("en-IN") : undefined;

  return (
    <div className="space-y-6">
      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Report type" className="input min-h-10 py-2 lg:max-w-xs">{types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year" className="input min-h-10 py-2 lg:w-32">{Array.from({ length: 8 }, (_, i) => thisYear - i).map((y) => <option key={y}>{y}</option>)}</select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={demo} onChange={(e) => setDemo(e.target.checked)} className="h-4 w-4 accent-forest" />Include DEMO records</label>
        <div className="flex gap-2 lg:ml-auto">
          <a href={`/api/reports/${type}?${qs}&format=csv`} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-forest ring-1 ring-line hover:bg-cream"><Download className="h-4 w-4" />CSV / Excel</a>
          <a href={`/api/reports/${type}?${qs}&format=pdf`} className="btn-primary min-h-10 px-4"><FileText className="h-4 w-4" />PDF</a>
        </div>
      </div>
      {err && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>}
      {loading && !r ? <div className="card skeleton h-80" /> : r && (
        <>
          <div className="grid gap-6 xl:grid-cols-3">
            <section className="card p-5 xl:col-span-1">
              <h2 className="font-display text-xl font-semibold text-forest">{r.title}</h2>
              <p className="mt-1 text-xs text-muted">{r.subtitle}</p>
              <dl className="mt-5 space-y-2.5 text-sm">{r.summary.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line/60 pb-2"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}</dl>
            </section>
            <div className="xl:col-span-2">{r.chart && <ChartCard title="Chart" data={r.chart} format={fmt} />}</div>
          </div>
          <section className="card overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-cream/50 text-xs uppercase text-muted"><tr>{r.columns.map((c) => <th key={c} className="px-4 py-3">{c}</th>)}</tr></thead>
              <tbody>{r.rows.map((row, i) => <tr key={i} className="border-b border-line/60">{row.map((c, j) => <td key={j} className="px-4 py-2.5">{typeof c === "number" ? c.toLocaleString("en-IN") : c}</td>)}</tr>)}</tbody>
            </table>
            {!r.rows.length && <p className="p-10 text-center text-sm text-muted">No records for this period.</p>}
          </section>
        </>
      )}
    </div>
  );
}
