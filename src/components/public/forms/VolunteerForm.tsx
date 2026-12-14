"use client";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2, HandHeart } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { api } from "@/hooks/useApi";
import { volunteerSchema } from "@/validations/public";
import { Field, FormAlert, applyServerErrors } from "./Field";
import { cn } from "@/lib/utils";

type In = z.input<typeof volunteerSchema>;

function ChipGroup({ options, value, onChange, id }: { options: string[]; value: string[]; onChange: (v: string[]) => void; id: string }) {
  return (
    <div id={id} className="flex flex-wrap gap-2" role="group">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])} className={cn("chip", on && "chip-active")}>
            {on && <CheckCircle2 className="mr-1.5 h-4 w-4" />}{o}
          </button>
        );
      })}
    </div>
  );
}

export function VolunteerForm({ interestOptions }: { interestOptions: string[] }) {
  const { dict, tv } = useI18n();
  const t = dict.volunteer;
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const { register, control, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<In, unknown, z.output<typeof volunteerSchema>>({
    resolver: zodResolver(volunteerSchema),
    defaultValues: { skills: [], interests: [], ageGroup: "", availability: "" },
  });
  const onSubmit = handleSubmit(async (v) => {
    setErr("");
    const r = await api("/api/volunteers", { method: "POST", json: v });
    if (r.ok) { setDone(true); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else { setErr(tv(r.error)); applyServerErrors(r.details, setError); }
  });
  if (done) return <FormAlert tone="success"><span className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5" />{t.success}</span></FormAlert>;
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {err && <FormAlert tone="error">{err}</FormAlert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.name} htmlFor="v-name" error={errors.name?.message} required><input id="v-name" autoComplete="name" className="input" {...register("name")} /></Field>
        <Field label={t.email} htmlFor="v-email" error={errors.email?.message} required><input id="v-email" type="email" autoComplete="email" className="input" {...register("email")} /></Field>
        <Field label={t.phone} htmlFor="v-phone" error={errors.phone?.message} required><input id="v-phone" type="tel" inputMode="tel" autoComplete="tel" className="input" {...register("phone")} /></Field>
        <Field label={t.city} htmlFor="v-city" error={errors.city?.message} required><input id="v-city" autoComplete="address-level2" className="input" {...register("city")} /></Field>
        <Field label={t.ageGroup} htmlFor="v-age" error={errors.ageGroup?.message}>
          <select id="v-age" className="input" {...register("ageGroup")}><option value="">—</option>{["18-25", "26-40", "41-60", "60+"].map((a) => <option key={a}>{a}</option>)}</select>
        </Field>
        <Field label={t.availability} htmlFor="v-av" error={errors.availability?.message} required>
          <select id="v-av" className="input" {...register("availability")}><option value="">—</option>{t.availabilityOptions.map((a) => <option key={a}>{a}</option>)}</select>
        </Field>
      </div>
      <Field label={t.interests} error={errors.interests?.message} required>
        <Controller control={control} name="interests" render={({ field }) => <ChipGroup id="v-int" options={interestOptions} value={field.value ?? []} onChange={field.onChange} />} />
      </Field>
      <Field label={t.skills} hint={t.skillsHint} error={errors.skills?.message}>
        <Controller control={control} name="skills" render={({ field }) => <ChipGroup id="v-sk" options={t.skillOptions} value={field.value ?? []} onChange={field.onChange} />} />
      </Field>
      <Field label={t.message} htmlFor="v-msg" error={errors.message?.message}><textarea id="v-msg" rows={4} className="input py-3" {...register("message")} /></Field>
      <div>
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 rounded accent-forest" {...register("consent")} /> <span>{t.consent}</span></label>
        {errors.consent && <p className="field-error">{tv(errors.consent.message)}</p>}
      </div>
      <button type="submit" disabled={isSubmitting} className="btn-primary w-full sm:w-auto"><HandHeart className="h-4 w-4" />{isSubmitting ? dict.common.sending : t.submit}</button>
    </form>
  );
}
