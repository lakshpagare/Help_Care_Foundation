"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { api } from "@/hooks/useApi";
import { newsletterSchema } from "@/validations/public";

type In = z.input<typeof newsletterSchema>;

export function NewsletterForm() {
  const { dict, locale, tv } = useI18n();
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const { register, handleSubmit, formState } = useForm<In, unknown, z.output<typeof newsletterSchema>>({ resolver: zodResolver(newsletterSchema), defaultValues: { email: "", locale } });
  const onSubmit = handleSubmit(async (v) => {
    setErr("");
    const r = await api("/api/newsletter", { method: "POST", json: v });
    if (r.ok) setDone(true);
    else setErr(tv(r.error));
  });
  if (done) return <p role="status" className="rounded-2xl bg-white/10 px-5 py-4 text-white ring-1 ring-white/15">{dict.home.subscribed}</p>;
  return (
    <form onSubmit={onSubmit} noValidate className="w-full">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="nl-email" className="sr-only">{dict.home.newsletterPlaceholder}</label>
        <input id="nl-email" type="email" autoComplete="email" placeholder={dict.home.newsletterPlaceholder} {...register("email")}
          className="min-h-12 flex-1 rounded-full border border-white/20 bg-white/10 px-5 text-white placeholder:text-white/50 focus:border-gold focus:outline-none focus:ring-4 focus:ring-gold/20" />
        <button type="submit" disabled={formState.isSubmitting} className="btn-gold min-h-12"><Send className="h-4 w-4" />{dict.home.subscribe}</button>
      </div>
      {(formState.errors.email || err) && <p className="mt-2 text-sm text-gold-100" role="alert">{tv(formState.errors.email?.message) || err}</p>}
    </form>
  );
}
