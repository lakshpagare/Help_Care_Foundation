import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SevaIcon } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import type { PublicCategory } from "@/services/public-data";
import { lt } from "@/lib/utils";

const TONE: Record<string, "forest" | "leaf" | "gold"> = {
  education: "forest", "senior-citizen": "gold", medical: "leaf", "food-donation": "gold", "jeev-daya": "leaf", "family-support": "forest", "other-social-work": "leaf",
};

export function SevaCard({ c, locale, cta }: { c: PublicCategory; locale: string; cta: string }) {
  const name = lt(c.name, locale);
  return (
    <Link href={`/${locale}/seva/${c.slug}`} className="group card flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative">
        <Media src={c.coverImage} alt={name} icon={c.icon} tone={TONE[c.slug] ?? "forest"} rounded={false} className="aspect-[16/10]" sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 100vw" />
        {c.coverImage && <span className="absolute -bottom-6 left-5 grid h-12 w-12 place-items-center rounded-2xl bg-white text-leaf shadow-soft ring-1 ring-line">
          <SevaIcon name={c.icon} className="h-6 w-6" strokeWidth={1.75} />
        </span>}
      </div>
      <div className={`flex flex-1 flex-col p-5 ${c.coverImage ? "pt-9" : "pt-5"}`}>
        <h3 className="font-display text-xl font-semibold text-forest">{name}</h3>
        <p className="mt-2 line-clamp-3 flex-1 text-[15px] leading-relaxed text-muted">{lt(c.shortDescription, locale)}</p>
        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-leaf">
          {cta} <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
