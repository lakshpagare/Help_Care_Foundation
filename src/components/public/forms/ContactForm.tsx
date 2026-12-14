"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { api } from "@/hooks/useApi";
import { contactSchema } from "@/validations/public";
import { Field, FormAlert, applyServerErrors } from "./Field";

type In = z.input<typeof contactSchema>;

export function ContactForm() {
  const { dict, tv } = useI18n();
  const t = dict.contact;
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle");
  const [err, setErr] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setError } = useForm<In, unknown, z.output<typeof contactSchema>>({ resolver: zodResolver(contactSchema) });
  const onSubmit = handleSubmit(async (v) => {
    const r = await api("/api/contact", { method: "POST", json: v });
    if (r.ok) { setStatus("ok"); reset(); }
    else { setStatus("err"); setErr(tv(r.error)); applyServerErrors(r.details, setError); }
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {status === "ok" && <FormAlert tone="success">{t.success}</FormAlert>}
      {status === "err" && <FormAlert tone="error">{err || dict.common.error}</FormAlert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.name} htmlFor="c-name" error={errors.name?.message} required><input id="c-name" autoComplete="name" className="input" {...register("name")} /></Field>
        <Field label={t.email} htmlFor="c-email" error={errors.email?.message} required><input id="c-email" type="email" autoComplete="email" className="input" {...register("email")} /></Field>
        <Field label={t.phone} htmlFor="c-phone" error={errors.phone?.message}><input id="c-phone" type="tel" inputMode="tel" autoComplete="tel" className="input" {...register("phone")} /></Field>
        <Field label={t.subject} htmlFor="c-subject" error={errors.subject?.message} required><input id="c-subject" className="input" {...register("subject")} /></Field>
      </div>
      <Field label={t.message} htmlFor="c-msg" error={errors.message?.message} required><textarea id="c-msg" rows={5} className="input py-3" {...register("message")} /></Field>
      <div className="hidden" aria-hidden="true"><input tabIndex={-1} autoComplete="off" {...register("website")} /></div>
      <p className="text-xs text-muted">{dict.common.privacyNote}</p>
      <button type="submit" disabled={isSubmitting} className="btn-primary w-full sm:w-auto"><Send className="h-4 w-4" />{isSubmitting ? dict.common.sending : t.send}</button>
    </form>
  );
}
