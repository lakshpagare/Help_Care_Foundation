"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CalendarCheck } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { api } from "@/hooks/useApi";
import { eventRegistrationSchema } from "@/validations/public";
import { Field, FormAlert, applyServerErrors } from "./Field";

type In = z.input<typeof eventRegistrationSchema>;

export function EventRegistrationForm({ eventId }: { eventId: string }) {
  const { dict, tv } = useI18n();
  const t = dict.events;
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<In, unknown, z.output<typeof eventRegistrationSchema>>({ resolver: zodResolver(eventRegistrationSchema), defaultValues: { attendees: 1 } });
  const onSubmit = handleSubmit(async (v) => {
    setErr("");
    const r = await api(`/api/events/${eventId}/register`, { method: "POST", json: v });
    if (r.ok) setDone(true);
    else { setErr(tv(r.error)); applyServerErrors(r.details, setError); }
  });
  if (done) return <FormAlert tone="success">{t.registered}</FormAlert>;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {err && <FormAlert tone="error">{err}</FormAlert>}
      <Field label={dict.volunteer.name} htmlFor="r-name" error={errors.name?.message} required><input id="r-name" autoComplete="name" className="input" {...register("name")} /></Field>
      <Field label={dict.volunteer.email} htmlFor="r-email" error={errors.email?.message} required><input id="r-email" type="email" autoComplete="email" className="input" {...register("email")} /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={dict.volunteer.phone} htmlFor="r-phone" error={errors.phone?.message}><input id="r-phone" type="tel" inputMode="tel" className="input" {...register("phone")} /></Field>
        <Field label={t.attendees} htmlFor="r-att" error={errors.attendees?.message}><input id="r-att" type="number" min={1} max={20} className="input" {...register("attendees")} /></Field>
      </div>
      <div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 rounded accent-forest" {...register("consent")} /> <span>{dict.common.privacyNote}</span></label>
        {errors.consent && <p className="field-error">{tv(errors.consent.message)}</p>}
      </div>
      <button type="submit" disabled={isSubmitting} className="btn-primary w-full"><CalendarCheck className="h-4 w-4" />{isSubmitting ? dict.common.sending : t.register}</button>
    </form>
  );
}
