"use client";
import Link from "next/link";
import { Compass } from "lucide-react";
import { useI18n } from "@/i18n/client";

export default function NotFound() {
  const { dict, locale } = useI18n();
  return (
    <section className="container-x grid min-h-[60vh] place-items-center py-24 text-center">
      <div className="max-w-lg">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-leaf-50 text-leaf"><Compass className="h-8 w-8" /></span>
        <p className="mt-6 font-display text-7xl font-semibold text-gold">404</p>
        <h1 className="h-display mt-2 text-3xl">{dict.notFound.title}</h1>
        <p className="mt-3 text-muted">{dict.notFound.body}</p>
        <Link href={`/${locale}`} className="btn-primary mt-8">{dict.notFound.home}</Link>
      </div>
    </section>
  );
}
