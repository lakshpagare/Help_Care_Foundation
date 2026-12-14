import Link from "next/link";
import type { Metadata } from "next";
import { XCircle } from "lucide-react";
import { getDictionary } from "@/i18n";
import type { Locale } from "@/config/site";

export const metadata: Metadata = { robots: { index: false } };

export default async function DonateFailed({ params, searchParams }: { params: Promise<{ locale: Locale }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale } = await params;
  const { id } = await searchParams;
  const dict = await getDictionary(locale);
  const t = dict.donate;
  return (
    <section className="container-x grid min-h-[70vh] place-items-center py-20">
      <div className="card w-full max-w-xl p-8 text-center sm:p-12">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-red-50"><XCircle className="h-10 w-10 text-red-600" /></span>
        <h1 className="h-display mt-6 text-3xl">{t.failedTitle}</h1>
        <p className="mt-3 text-muted">{t.failedBody}</p>
        {id && <p className="mt-4 text-sm text-muted">{t.donationId}: <span className="font-mono">{id.slice(0, 40)}</span></p>}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href={`/${locale}/donate`} className="btn-primary">{t.tryAgain}</Link>
          <Link href={`/${locale}/contact`} className="btn-outline">{dict.common.contactUs}</Link>
        </div>
      </div>
    </section>
  );
}
