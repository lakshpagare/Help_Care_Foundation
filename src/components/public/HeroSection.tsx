import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { Media } from "@/components/ui/Media";
import { LogoMark } from "@/components/ui/Logo";

export function HeroSection({ eyebrow, title, subtitle, image, primary, secondary, badges }: {
  eyebrow: string; title: string; subtitle: string; image?: string | null;
  primary: { href: string; label: string }; secondary: { href: string; label: string }; badges: string[];
}) {
  return (
    <section className="relative isolate overflow-hidden bg-forest-900">
      {/* Background: uploaded HD photo when available, otherwise brand composition */}
      {image ? (
        <Media src={image} alt="" priority rounded={false} sizes="100vw" className="absolute inset-0 -z-20" />
      ) : (
        <div className="grain absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_top_right,_#26734D_0%,_#174B35_45%,_#0F3324_100%)]">
          <div className="leaf-pattern absolute inset-0" />
          <LogoMark className="absolute -right-24 top-1/2 h-[560px] w-[560px] -translate-y-1/2 opacity-[0.07] sm:-right-10 lg:right-10" />
        </div>
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest-900/95 via-forest-900/70 to-forest-900/20" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-forest-900/80 to-transparent" />

      <div className="container-x flex min-h-[78svh] flex-col justify-center py-20 sm:py-24 lg:min-h-[86vh]">
        <div className="max-w-3xl animate-fade-up">
          <span className="eyebrow text-gold"><span className="h-px w-8 bg-gold" aria-hidden="true" />{eyebrow}</span>
          <h1 className="mt-6 font-display text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">{title}</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80 sm:text-xl">{subtitle}</p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link href={secondary.href} className="btn-gold min-h-14 px-8 text-base">{secondary.label}<ArrowRight className="h-5 w-5" /></Link>
            <Link href={primary.href} className="btn-ghost-light min-h-14 px-8 text-base"><Heart className="h-5 w-5" />{primary.label}</Link>
          </div>
          <ul className="mt-12 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
            {badges.map((b) => <li key={b} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-gold" />{b}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
