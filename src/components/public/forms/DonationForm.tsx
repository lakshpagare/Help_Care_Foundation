"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Building2, CreditCard, FlaskConical, GraduationCap, HandHeart, HeartHandshake, Lock, PawPrint, Soup, Stethoscope } from "lucide-react";
import { useI18n, fill } from "@/i18n/client";
import { api } from "@/hooks/useApi";
import { donationSchema } from "@/validations/public";
import { DONATION_PURPOSES, SUGGESTED_AMOUNTS_RUPEES, type DonationPurpose } from "@/config/site";
import { Field, FormAlert, applyServerErrors } from "./Field";
import { cn } from "@/lib/utils";

type In = z.input<typeof donationSchema>;
type Out = z.output<typeof donationSchema>;

const PURPOSE_ICON: Record<DonationPurpose, typeof HandHeart> = {
  general: HandHeart, education: GraduationCap, medical: Stethoscope, "senior-citizen": HeartHandshake, food: Soup, "jeev-daya": PawPrint,
};

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayCtor = new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };

function loadRazorpay(): Promise<RazorpayCtor | null> {
  return new Promise((resolve) => {
    const w = window as unknown as { Razorpay?: RazorpayCtor };
    if (w.Razorpay) return resolve(w.Razorpay);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve((window as unknown as { Razorpay?: RazorpayCtor }).Razorpay ?? null);
    s.onerror = () => resolve(null);
    document.body.appendChild(s);
  });
}

export type DonationFormProps = {
  mode: "razorpay" | "test" | "offline";
  monthlyEnabled: boolean;
  minAmount: number;
  has80G: boolean;
  bank: { accountName?: string; accountNumber?: string; ifsc?: string; bankName?: string; branch?: string; upiId?: string };
  initialPurpose?: DonationPurpose;
  project?: { id: string; title: string } | null;
  orgName: string;
};

export function DonationForm(props: DonationFormProps) {
  const { dict, locale, tv } = useI18n();
  const t = dict.donate;
  const router = useRouter();
  const [method, setMethod] = useState<"online" | "bank-transfer">(props.mode === "offline" ? "bank-transfer" : "online");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [testOrder, setTestOrder] = useState<{ donationId: string } | null>(null);
  const [bankDone, setBankDone] = useState("");
  const bankReady = !!(props.bank.accountNumber && props.bank.ifsc) || !!props.bank.upiId;

  const { register, control, handleSubmit, setValue, formState: { errors }, setError } = useForm<In, unknown, Out>({
    resolver: zodResolver(donationSchema),
    defaultValues: { amount: 1000, purpose: props.initialPurpose ?? "general", frequency: "one-time", method, anonymous: false, project: props.project?.id ?? "" },
  });
  const amount = Number(useWatch({ control, name: "amount" })) || 0;
  const amountLabel = useMemo(() => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount), [amount]);

  const goSuccess = (d: { donationId: string; receiptToken?: string; status: string }) => {
    if (d.status === "failed") return router.push(`/${locale}/donate/failed?id=${encodeURIComponent(d.donationId)}`);
    router.push(`/${locale}/donate/success?id=${encodeURIComponent(d.donationId)}${d.receiptToken ? `&t=${encodeURIComponent(d.receiptToken)}` : ""}`);
  };

  const onSubmit = handleSubmit(async (v) => {
    setErr("");
    if (v.amount < props.minAmount) return setError("amount", { message: "validation.amountMin" });
    setBusy(true);
    const r = await api<{ mode: string; donationId: string; orderId?: string; amount?: number; currency?: string; keyId?: string; prefill?: Record<string, string> }>(
      "/api/payments/create-order", { method: "POST", json: { ...v, method } },
    );
    if (!r.ok) {
      setBusy(false);
      setErr(tv(r.error));
      applyServerErrors(r.details, setError);
      return;
    }
    const d = r.data;
    if (d.mode === "bank-transfer") { setBusy(false); setBankDone(d.donationId); return; }
    if (d.mode === "test") { setBusy(false); setTestOrder({ donationId: d.donationId }); return; }

    const Razorpay = await loadRazorpay();
    if (!Razorpay) { setBusy(false); setErr(t.unavailable); return; }
    const rzp = new Razorpay({
      key: d.keyId, amount: d.amount, currency: d.currency, order_id: d.orderId, name: props.orgName,
      description: t.purposes[v.purpose as DonationPurpose], prefill: d.prefill, theme: { color: "#174B35" },
      handler: async (resp: RazorpayResponse) => {
        const vr = await api<{ status: string; donationId: string; receiptToken?: string }>("/api/payments/verify", { method: "POST", json: { donationId: d.donationId, ...resp } });
        if (vr.ok) goSuccess(vr.data);
        else router.push(`/${locale}/donate/failed?id=${encodeURIComponent(d.donationId)}`);
      },
      modal: { ondismiss: () => setBusy(false) },
    });
    rzp.on("payment.failed", () => router.push(`/${locale}/donate/failed?id=${encodeURIComponent(d.donationId)}`));
    rzp.open();
  });

  const simulate = async (outcome: "success" | "failure") => {
    if (!testOrder) return;
    setBusy(true);
    const r = await api<{ status: string; donationId: string; receiptToken?: string }>("/api/payments/verify", { method: "POST", json: { donationId: testOrder.donationId, test: true, testOutcome: outcome } });
    setBusy(false);
    if (r.ok) goSuccess(r.data);
    else setErr(r.error);
  };

  if (bankDone) return <FormAlert tone="success">{t.bankThanks} <strong className="ml-1">{t.donationId}: {bankDone}</strong></FormAlert>;

  if (testOrder) {
    return (
      <div className="space-y-5 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 p-6">
        <div className="flex items-center gap-2 text-amber-900"><FlaskConical className="h-5 w-5" /><strong className="tracking-wider">{t.testMode}</strong></div>
        <p className="text-sm text-amber-900/90">{t.testModeBody}</p>
        <p className="text-sm font-medium text-amber-900">{t.donationId}: {testOrder.donationId} · {amountLabel}</p>
        {err && <FormAlert tone="error">{err}</FormAlert>}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" disabled={busy} onClick={() => simulate("success")} className="btn bg-amber-600 text-white hover:bg-amber-700">{t.simulateSuccess}</button>
          <button type="button" disabled={busy} onClick={() => simulate("failure")} className="btn border border-amber-600 text-amber-800 hover:bg-amber-100">{t.simulateFailure}</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-8">
      {props.mode === "test" && (
        <FormAlert tone="info"><span className="flex gap-2"><FlaskConical className="h-5 w-5 shrink-0" /><span><strong>{t.testMode}:</strong> {t.testModeBody}</span></span></FormAlert>
      )}
      {props.project && (
        <div className="rounded-xl bg-leaf-50 px-4 py-3 text-sm text-forest ring-1 ring-leaf/15">{t.project}: <strong>{props.project.title}</strong></div>
      )}

      {/* 1. Purpose */}
      <fieldset>
        <legend className="mb-3 font-display text-lg font-semibold text-forest">1. {t.purpose}</legend>
        <Controller control={control} name="purpose" render={({ field }) => (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {DONATION_PURPOSES.map((p) => {
              const Icon = PURPOSE_ICON[p];
              const on = field.value === p;
              return (
                <button key={p} type="button" aria-pressed={on} onClick={() => field.onChange(p)}
                  className={cn("flex min-h-[76px] flex-col items-start justify-between gap-2 rounded-2xl border p-3.5 text-left text-sm font-semibold transition", on ? "border-forest bg-forest text-white shadow-soft" : "border-line bg-white text-ink hover:border-leaf")}>
                  <Icon className={cn("h-5 w-5", on ? "text-gold" : "text-leaf")} aria-hidden="true" />
                  {t.purposes[p]}
                </button>
              );
            })}
          </div>
        )} />
      </fieldset>

      {/* 2. Amount */}
      <fieldset>
        <legend className="mb-3 font-display text-lg font-semibold text-forest">2. {t.amount}</legend>
        {props.monthlyEnabled && (
          <Controller control={control} name="frequency" render={({ field }) => (
            <div className="mb-4 inline-flex rounded-full bg-cream p-1 ring-1 ring-line" role="radiogroup" aria-label={t.frequency}>
              {(["one-time", "monthly"] as const).map((f) => (
                <button key={f} type="button" role="radio" aria-checked={field.value === f} onClick={() => field.onChange(f)}
                  className={cn("rounded-full px-5 py-2 text-sm font-semibold transition", field.value === f ? "bg-white text-forest shadow-soft" : "text-muted")}>
                  {f === "one-time" ? t.oneTime : t.monthly}
                </button>
              ))}
            </div>
          )} />
        )}
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          {SUGGESTED_AMOUNTS_RUPEES.map((a) => (
            <button key={a} type="button" aria-pressed={amount === a} onClick={() => setValue("amount", a, { shouldValidate: true })}
              className={cn("min-h-12 rounded-xl border text-[15px] font-semibold transition", amount === a ? "border-gold bg-gold-100 text-forest ring-2 ring-gold/40" : "border-line bg-white hover:border-leaf")}>
              ₹{a.toLocaleString("en-IN")}
            </button>
          ))}
        </div>
        <div className="mt-3">
          <Field label={t.customAmount} htmlFor="d-amt" error={errors.amount?.message}>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">₹</span>
              <input id="d-amt" type="number" inputMode="numeric" min={props.minAmount} step={1} className="input pl-9 text-lg font-semibold" {...register("amount")} />
            </div>
          </Field>
        </div>
      </fieldset>

      {/* 3. Details */}
      <fieldset>
        <legend className="mb-3 font-display text-lg font-semibold text-forest">3. {t.yourDetails}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.name} htmlFor="d-name" error={errors.donorName?.message} required><input id="d-name" autoComplete="name" className="input" {...register("donorName")} /></Field>
          <Field label={t.email} htmlFor="d-email" error={errors.email?.message} required><input id="d-email" type="email" autoComplete="email" className="input" {...register("email")} /></Field>
          <Field label={t.phone} htmlFor="d-phone" error={errors.phone?.message}><input id="d-phone" type="tel" inputMode="tel" autoComplete="tel" className="input" {...register("phone")} /></Field>
          {props.has80G && <Field label={t.pan} htmlFor="d-pan" error={errors.pan?.message}><input id="d-pan" className="input uppercase" maxLength={10} {...register("pan")} /></Field>}
        </div>
        <div className="mt-4">
          <Field label={t.message} htmlFor="d-msg" error={errors.message?.message}><textarea id="d-msg" rows={3} className="input py-3" {...register("message")} /></Field>
        </div>
        <label className="mt-4 flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 rounded accent-forest" {...register("anonymous")} /> <span>{t.anonymous}</span></label>
      </fieldset>

      {/* 4. Method */}
      <fieldset>
        <div className="grid grid-cols-2 gap-2.5">
          {props.mode !== "offline" && (
            <button type="button" aria-pressed={method === "online"} onClick={() => { setMethod("online"); setValue("method", "online"); }}
              className={cn("flex min-h-14 items-center justify-center gap-2 rounded-xl border text-sm font-semibold", method === "online" ? "border-forest bg-leaf-50 text-forest" : "border-line")}>
              <CreditCard className="h-5 w-5" />{t.payOnline}
            </button>
          )}
          <button type="button" aria-pressed={method === "bank-transfer"} onClick={() => { setMethod("bank-transfer"); setValue("method", "bank-transfer"); }}
            className={cn("flex min-h-14 items-center justify-center gap-2 rounded-xl border text-sm font-semibold", method === "bank-transfer" ? "border-forest bg-leaf-50 text-forest" : "border-line", props.mode === "offline" && "col-span-2")}>
            <Building2 className="h-5 w-5" />{t.bankTransfer}
          </button>
        </div>
        {method === "bank-transfer" && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-4 space-y-4 overflow-hidden">
            <div className="rounded-2xl bg-cream p-5 text-sm ring-1 ring-line">
              <h3 className="mb-3 font-semibold text-forest">{t.bankDetails}</h3>
              {bankReady ? (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                  {[["Account name", props.bank.accountName], ["Account no.", props.bank.accountNumber], ["IFSC", props.bank.ifsc], ["Bank", props.bank.bankName], ["Branch", props.bank.branch], ["UPI", props.bank.upiId]]
                    .filter(([, v]) => v).map(([k, v]) => (<div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="break-all font-medium">{v}</dd></div>))}
                </dl>
              ) : <p className="text-muted">{t.bankPending}</p>}
            </div>
            {bankReady && <Field label={t.transactionRef} htmlFor="d-ref" error={errors.transactionRef?.message} required><input id="d-ref" className="input" {...register("transactionRef")} /></Field>}
          </motion.div>
        )}
      </fieldset>

      <div className="space-y-4 border-t border-line pt-6">
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 rounded accent-forest" {...register("consent")} /> <span>{t.consent}</span></label>
        {errors.consent && <p className="field-error">{tv(errors.consent.message)}</p>}
        <p className="text-xs text-muted">{props.has80G ? t.has80G : t.no80G}</p>
        {err && <FormAlert tone="error">{err}</FormAlert>}
        <button type="submit" disabled={busy || (method === "bank-transfer" && !bankReady)} className="btn-primary min-h-14 w-full text-base">
          <Lock className="h-4 w-4" />{busy ? t.processing : method === "bank-transfer" ? t.bankSubmit : fill(t.proceed, { amount: amountLabel })}
        </button>
        {method === "online" && <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted"><Lock className="h-3.5 w-3.5" />{t.secure}</p>}
      </div>
    </form>
  );
}
