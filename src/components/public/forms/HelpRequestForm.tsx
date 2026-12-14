"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FileUp, Loader2, ShieldCheck, X } from "lucide-react";
import { useI18n, fill } from "@/i18n/client";
import { api, uploadFile } from "@/hooks/useApi";
import { helpRequestSchema } from "@/validations/public";
import { Field, FormAlert, applyServerErrors } from "./Field";

type In = z.input<typeof helpRequestSchema>;

export function HelpRequestForm({ categories }: { categories: { value: string; label: string }[] }) {
  const { dict, tv } = useI18n();
  const t = dict.help;
  const [refId, setRefId] = useState("");
  const [err, setErr] = useState("");
  const [docs, setDocs] = useState<{ name: string; url: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<In, unknown, z.output<typeof helpRequestSchema>>({ resolver: zodResolver(helpRequestSchema), defaultValues: { documents: [] } });

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setErr("");
    for (const f of Array.from(files).slice(0, 5 - docs.length)) {
      const r = await uploadFile("/api/public-uploads", f);
      if (r.ok) setDocs((d) => [...d, { name: f.name, url: r.data.url }]);
      else { setErr(r.status === 503 ? t.uploadUnavailable : r.error); break; }
    }
    setUploading(false);
  };

  const onSubmit = handleSubmit(async (v) => {
    setErr("");
    const r = await api<{ requestId: string }>("/api/help-requests", { method: "POST", json: { ...v, documents: docs.map((d) => d.url) } });
    if (r.ok) { setRefId(r.data.requestId); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else { setErr(tv(r.error)); applyServerErrors(r.details, setError); }
  });

  if (refId) return <FormAlert tone="success">{fill(t.success, { id: refId })}</FormAlert>;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormAlert tone="info"><span className="flex gap-2"><ShieldCheck className="h-5 w-5 shrink-0" />{t.privacy}</span></FormAlert>
      {err && <FormAlert tone="error">{err}</FormAlert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.name} htmlFor="h-name" error={errors.name?.message} required><input id="h-name" autoComplete="name" className="input" {...register("name")} /></Field>
        <Field label={t.phone} htmlFor="h-phone" error={errors.phone?.message} required><input id="h-phone" type="tel" inputMode="tel" className="input" {...register("phone")} /></Field>
        <Field label={t.email} htmlFor="h-email" error={errors.email?.message}><input id="h-email" type="email" className="input" {...register("email")} /></Field>
        <Field label={t.city} htmlFor="h-city" error={errors.city?.message} required><input id="h-city" className="input" {...register("city")} /></Field>
      </div>
      <Field label={t.category} htmlFor="h-cat" error={errors.category?.message} required>
        <select id="h-cat" className="input" {...register("category")} defaultValue=""><option value="" disabled>—</option>{categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
      </Field>
      <Field label={t.requiredSupport} htmlFor="h-sup" error={errors.requiredSupport?.message} required><input id="h-sup" className="input" {...register("requiredSupport")} /></Field>
      <Field label={t.description} htmlFor="h-desc" error={errors.description?.message} required><textarea id="h-desc" rows={5} className="input py-3" {...register("description")} /></Field>
      <Field label={t.documents} hint={t.documentsHint}>
        <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-cream/40 p-4 text-sm text-muted transition hover:border-leaf">
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileUp className="h-5 w-5" />}
          <span>{t.documentsHint}</span>
          <input type="file" className="sr-only" accept="application/pdf,image/jpeg,image/png,image/webp" multiple disabled={uploading || docs.length >= 5} onChange={(e) => onFiles(e.target.files)} />
        </label>
        {docs.length > 0 && (
          <ul className="mt-2 space-y-1">
            {docs.map((d) => (
              <li key={d.url} className="flex items-center justify-between rounded-lg bg-cream px-3 py-2 text-sm">
                <span className="truncate">{d.name}</span>
                <button type="button" aria-label="Remove" onClick={() => setDocs((x) => x.filter((y) => y.url !== d.url))}><X className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </Field>
      <div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 rounded accent-forest" {...register("consent")} /> <span>{t.consent}</span></label>
        {errors.consent && <p className="field-error">{tv(errors.consent.message)}</p>}
      </div>
      <button type="submit" disabled={isSubmitting || uploading} className="btn-primary w-full sm:w-auto">{isSubmitting ? dict.common.sending : t.submit}</button>
    </form>
  );
}
