"use client";
import { useState, type ReactNode } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, CircleOff, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { settingsSchema } from "@/validations/admin";
import type { OrgSettings } from "@/services/settings";
import { api } from "@/hooks/useApi";
import { ImageUploader } from "./ImageUploader";
import { Toast } from "./ui";

type In = z.input<typeof settingsSchema>;

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="font-semibold text-forest">{title}</h2>
      {description && <p className="mt-1 text-xs text-muted">{description}</p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

const IMPACT_KEYS = ["people-helped", "students-supported", "medical-camps", "seniors-supported", "food-kits", "animal-welfare", "projects-completed", "other"];

export function SettingsForm({ initial, canWrite, integrations }: { initial: OrgSettings; canWrite: boolean; integrations: Record<string, boolean> }) {
  const [toast, setToast] = useState<{ m: string; t: "success" | "error" } | null>(null);
  const { configured: _c, ...defaults } = initial;
  void _c;
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<In>({
    resolver: zodResolver(settingsSchema),
    defaultValues: defaults as unknown as In,
  });
  const metrics = useFieldArray({ control, name: "impactMetrics" });
  const reports = useFieldArray({ control, name: "annualReports" });

  const onSubmit = handleSubmit(async (v) => {
    const r = await api("/api/admin/settings", { method: "PUT", json: v });
    setToast(r.ok ? { m: "Settings saved and published", t: "success" } : { m: r.error, t: "error" });
  }, () => setToast({ m: "Please fix the highlighted fields", t: "error" }));

  const L = (name: string, label: string, area = false) => (
    <>
      {(["en", "mr"] as const).map((l) => (
        <div key={l}>
          <label className="label">{label} ({l === "en" ? "English" : "मराठी"})</label>
          {area ? <textarea rows={3} lang={l} className="input py-3" disabled={!canWrite} {...register(`${name}.${l}` as never)} /> : <input lang={l} className="input" disabled={!canWrite} {...register(`${name}.${l}` as never)} />}
        </div>
      ))}
    </>
  );
  const T = (name: string, label: string, help?: string) => {
    const err = name.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], errors) as { message?: string } | undefined;
    return (
      <div>
        <label className="label">{label}</label>
        <input className="input" disabled={!canWrite} {...register(name as never)} />
        {help && !err && <p className="mt-1 text-xs text-muted">{help}</p>}
        {err?.message && <p className="field-error">{err.message}</p>}
      </div>
    );
  };
  const C = (name: string, label: string) => <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-forest" disabled={!canWrite} {...register(name as never)} />{label}</label>;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <section className="card p-5 sm:p-6">
        <h2 className="font-semibold text-forest">Integrations</h2>
        <p className="mt-1 text-xs text-muted">Configured through environment variables on the server (never stored in the database).</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {Object.entries(integrations).map(([k, on]) => (
            <li key={k} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${on ? "bg-leaf-50 text-forest" : "bg-gray-100 text-gray-600"}`}>{on ? <CheckCircle2 className="h-3.5 w-3.5" /> : <CircleOff className="h-3.5 w-3.5" />}{k}</li>
          ))}
        </ul>
      </section>

      <Section title="Identity">{L("name", "Organisation name")}{L("tagline", "Tagline")}</Section>

      <Section title="Announcement bar" description="Shown at the very top of every page when enabled.">
        <div className="sm:col-span-2">{C("announcement.enabled", "Show announcement bar")}</div>
        {L("announcement.text", "Announcement text")}
        {T("announcement.link", "Link (optional)", "e.g. /en/donate or https://…")}
      </Section>

      <Section title="Contact details" description="Leave blank until real details are confirmed — the site shows “To be configured” instead of invented values.">
        {T("contact.phone", "Phone")}
        {T("contact.whatsapp", "WhatsApp number", "Digits with country code, e.g. 919800000000")}
        {T("contact.email", "Public email")}
        {T("contact.mapEmbedUrl", "Google Maps embed URL", "Google Maps → Share → Embed a map → copy the src URL")}
        {L("contact.address", "Address", true)}
        {L("contact.officeHours", "Office hours")}
      </Section>

      <Section title="Social media">
        {T("social.facebook", "Facebook URL")}{T("social.instagram", "Instagram URL")}{T("social.youtube", "YouTube URL")}{T("social.x", "X / Twitter URL")}{T("social.linkedin", "LinkedIn URL")}
      </Section>

      <Section title="Legal & tax" description="80G wording appears on the site and receipts ONLY when enabled with a registration number. Enable only with valid, verified approval.">
        {T("legal.registrationNumber", "Registration number")}
        {T("legal.panNumber", "Organisation PAN")}
        <div>{C("legal.has80G", "80G approval is active")}</div>
        <div>{C("legal.has12A", "12A registration is active")}</div>
        {T("legal.reg80GNumber", "80G registration number")}
        {T("legal.reg80GValidity", "80G validity (e.g. AY 2025-26 to 2029-30)")}
      </Section>

      <Section title="Bank transfer details" description="Shown on the donate page for bank/UPI transfers.">
        {T("bank.accountName", "Account name")}{T("bank.accountNumber", "Account number")}{T("bank.ifsc", "IFSC")}{T("bank.bankName", "Bank name")}{T("bank.branch", "Branch")}{T("bank.upiId", "UPI ID")}
      </Section>

      <Section title="Donations">
        <div>{C("donations.monthlyEnabled", "Offer monthly giving option")}</div>
        {T("donations.minAmountRupees", "Minimum donation (₹)")}
      </Section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div><h2 className="font-semibold text-forest">Impact metrics</h2><p className="mt-1 text-xs text-muted">Only metrics marked <b>Verified</b> (and not DEMO) are shown as achievements on the public site.</p></div>
          {canWrite && <button type="button" className="btn-outline min-h-9 px-3 text-xs" onClick={() => metrics.append({ key: "people-helped", label: { en: "", mr: "" }, value: 0, year: new Date().getFullYear(), verified: false, isDemo: false })}><Plus className="h-4 w-4" />Add metric</button>}
        </div>
        <div className="mt-4 space-y-3">
          {metrics.fields.map((f, i) => (
            <div key={f.id} className="grid gap-2 rounded-xl bg-cream/50 p-3 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-2"><label className="text-xs text-muted">Key</label><select className="input min-h-10 py-1.5" disabled={!canWrite} {...register(`impactMetrics.${i}.key`)}>{IMPACT_KEYS.map((k) => <option key={k}>{k}</option>)}</select></div>
              <div className="sm:col-span-3"><label className="text-xs text-muted">Label (EN)</label><input className="input min-h-10 py-1.5" disabled={!canWrite} {...register(`impactMetrics.${i}.label.en`)} /></div>
              <div className="sm:col-span-3"><label className="text-xs text-muted">Label (मराठी)</label><input className="input min-h-10 py-1.5" disabled={!canWrite} {...register(`impactMetrics.${i}.label.mr`)} /></div>
              <div className="sm:col-span-1"><label className="text-xs text-muted">Value</label><input type="number" className="input min-h-10 py-1.5" disabled={!canWrite} {...register(`impactMetrics.${i}.value`)} /></div>
              <div className="sm:col-span-1"><label className="text-xs text-muted">Year</label><input type="number" className="input min-h-10 py-1.5" disabled={!canWrite} {...register(`impactMetrics.${i}.year`)} /></div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" className="accent-forest" disabled={!canWrite} {...register(`impactMetrics.${i}.verified`)} />Verified</label>
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" className="accent-forest" disabled={!canWrite} {...register(`impactMetrics.${i}.isDemo`)} />Demo</label>
                {canWrite && <button type="button" aria-label="Remove metric" onClick={() => metrics.remove(i)} className="ml-auto text-red-600"><Trash2 className="h-4 w-4" /></button>}
              </div>
            </div>
          ))}
          {!metrics.fields.length && <p className="text-sm text-muted">No metrics yet.</p>}
        </div>
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-forest">Annual reports</h2>
          {canWrite && <button type="button" className="btn-outline min-h-9 px-3 text-xs" onClick={() => reports.append({ year: new Date().getFullYear(), title: { en: "", mr: "" }, url: "" })}><Plus className="h-4 w-4" />Add report</button>}
        </div>
        <div className="mt-4 space-y-3">
          {reports.fields.map((f, i) => (
            <div key={f.id} className="grid gap-3 rounded-xl bg-cream/50 p-3 sm:grid-cols-12 sm:items-start">
              <div className="sm:col-span-2"><label className="text-xs text-muted">Year</label><input type="number" className="input min-h-10 py-1.5" disabled={!canWrite} {...register(`annualReports.${i}.year`)} /></div>
              <div className="sm:col-span-3"><label className="text-xs text-muted">Title (EN)</label><input className="input min-h-10 py-1.5" disabled={!canWrite} {...register(`annualReports.${i}.title.en`)} /></div>
              <div className="sm:col-span-3"><label className="text-xs text-muted">Title (मराठी)</label><input className="input min-h-10 py-1.5" disabled={!canWrite} {...register(`annualReports.${i}.title.mr`)} /></div>
              <div className="sm:col-span-3"><label className="text-xs text-muted">PDF</label><Controller control={control} name={`annualReports.${i}.url`} render={({ field }) => <ImageUploader value={field.value} onChange={field.onChange} kind="document" folder="reports" disabled={!canWrite} />} />
                {errors.annualReports?.[i]?.url && <p className="field-error">{errors.annualReports[i]?.url?.message}</p>}</div>
              {canWrite && <button type="button" aria-label="Remove report" onClick={() => reports.remove(i)} className="text-red-600 sm:col-span-1 sm:mt-6"><Trash2 className="h-4 w-4" /></button>}
            </div>
          ))}
          {!reports.fields.length && <p className="text-sm text-muted">No annual reports uploaded.</p>}
        </div>
      </section>

      <Section title="Footer">{L("footer.about", "About text", true)}{L("footer.copyright", "Copyright line")}</Section>

      <Section title="Default SEO">
        {L("seo.title", "Site title")}{L("seo.description", "Meta description", true)}
        <div className="sm:col-span-2"><label className="label">Social share image (1200×630)</label><Controller control={control} name="seo.ogImage" render={({ field }) => <ImageUploader value={field.value ?? ""} onChange={field.onChange} folder="seo" disabled={!canWrite} />} /></div>
      </Section>

      {canWrite && (
        <div className="sticky bottom-4 z-10 flex justify-end">
          <button type="submit" disabled={isSubmitting} className="btn-primary shadow-lift">{isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save settings</button>
        </div>
      )}
      {toast && <Toast message={toast.m} tone={toast.t} onDone={() => setToast(null)} />}
    </form>
  );
}
