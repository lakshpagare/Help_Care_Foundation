"use client";
import type { ReactNode } from "react";
import { useI18n } from "@/i18n/client";

export function Field({ label, error, children, hint, htmlFor, required }: { label: string; error?: string; children: ReactNode; hint?: string; htmlFor?: string; required?: boolean }) {
  const { tv } = useI18n();
  return (
    <div>
      <label htmlFor={htmlFor} className="label">{label}{required && <span className="text-red-700" aria-hidden="true"> *</span>}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && <p className="field-error" role="alert">{tv(error)}</p>}
    </div>
  );
}

export function FormAlert({ tone, children }: { tone: "success" | "error" | "info"; children: ReactNode }) {
  const cls = tone === "success" ? "bg-leaf-50 text-forest ring-leaf/20" : tone === "error" ? "bg-red-50 text-red-800 ring-red-200" : "bg-gold-100 text-forest-900 ring-gold/30";
  return <div role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ring-1 ${cls}`}>{children}</div>;
}

export function applyServerErrors(details: unknown, setError: (name: never, e: { message: string }) => void) {
  if (details && typeof details === "object" && !Array.isArray(details)) {
    for (const [k, v] of Object.entries(details as Record<string, string[]>)) if (Array.isArray(v) && v[0]) setError(k as never, { message: v[0] });
  }
}
