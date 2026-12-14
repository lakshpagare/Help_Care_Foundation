import Link from "next/link";
import crypto from "node:crypto";
import type { Metadata } from "next";
import { CheckCircle2, Clock, Download, FlaskConical } from "lucide-react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";
import { safeQuery } from "@/lib/db";
import { Donation } from "@/models";
import { formatINR } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false } };

type D = { donationId: string; status: string; amount: number; receiptNumber?: string; isTest?: boolean; receiptToken?: string; donorName: string };

export default async function DonateSuccess({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await params;
  const { id = "", t: token = "" } = await searchParams;
  const dict = await getDictionary(locale);
  const t = dict.donate;
  const d = await safeQuery(() => Donation.findOne({ donationId: id.slice(0, 40) }).select("donationId status amount receiptNumber isTest receiptToken donorName").lean<D>(), null);
  // Show details only to the holder of the receipt token; never trust the URL alone for "paid".
  const authorised = !!d && !!d.receiptToken && token.length === d.receiptToken.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(d.receiptToken));
  const paid = authorised && d!.status === "paid";

  return (
    <section className="container-x grid min-h-[70vh] place-items-center py-20">
      <div className="card w-full max-w-xl p-8 text-center sm:p-12">
        {paid ? (
          <>
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-leaf-50"><CheckCircle2 className="h-10 w-10 text-leaf" /></span>
            <h1 className="h-display mt-6 text-3xl">{t.successTitle}</h1>
            {d!.isTest ? (
              <p className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 ring-1 ring-amber-200"><FlaskConical className="h-4 w-4" />{t.successTest}</p>
            ) : <p className="mt-3 text-muted">{t.successBody}</p>}
            <dl className="mt-8 grid grid-cols-2 gap-4 rounded-2xl bg-cream p-5 text-left text-sm">
              <div><dt className="text-muted">{t.amount}</dt><dd className="font-display text-xl font-semibold text-forest">{formatINR(d!.amount)}</dd></div>
              <div><dt className="text-muted">{t.receiptNo}</dt><dd className="font-semibold">{d!.receiptNumber}</dd></div>
              <div className="col-span-2"><dt className="text-muted">{t.donationId}</dt><dd className="font-mono text-xs">{d!.donationId}</dd></div>
            </dl>
            <a href={`/api/donations/${encodeURIComponent(d!.donationId)}/receipt?token=${encodeURIComponent(token)}`} className="btn-primary mt-8 w-full"><Download className="h-4 w-4" />{t.receipt}</a>
          </>
        ) : (
          <>
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gold-100"><Clock className="h-10 w-10 text-gold-600" /></span>
            <h1 className="h-display mt-6 text-3xl">{t.processingTitle}</h1>
            <p className="mt-3 text-muted">{t.processingBody}</p>
            {id && <p className="mt-4 text-sm text-muted">{t.donationId}: <span className="font-mono">{id.slice(0, 40)}</span></p>}
          </>
        )}
        <Link href={`/${locale}`} className="mt-6 inline-block text-sm font-semibold text-leaf">{dict.notFound.home}</Link>
      </div>
    </section>
  );
}
