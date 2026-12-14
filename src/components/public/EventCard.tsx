import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { Media } from "@/components/ui/Media";
import { DemoBadge } from "./DemoBadge";
import type { PublicEvent } from "@/services/public-data";
import type { Dictionary } from "@/i18n";
import { lt } from "@/lib/utils";

export function EventCard({ e, locale, dict, compact = false }: { e: PublicEvent; locale: string; dict: Dictionary; compact?: boolean }) {
  const d = new Date(e.startAt);
  const loc = locale === "mr" ? "mr-IN" : "en-IN";
  const title = lt(e.title, locale);
  return (
    <Link href={`/${locale}/events/${e.slug}`} className="group card flex h-full overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift sm:flex-col">
      {!compact && (
        <div className="relative hidden sm:block">
          <Media src={e.coverImage} alt={title} icon="Users" tone="gold" rounded={false} className="aspect-[16/9]" sizes="(min-width:1024px) 30vw, 45vw" />
          {e.isDemo && <DemoBadge label={dict.common.demo} className="absolute left-4 top-4" />}
        </div>
      )}
      <div className="flex flex-1 gap-4 p-5">
        <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-forest text-white">
          <span className="text-[11px] font-semibold uppercase text-gold">{d.toLocaleDateString(loc, { month: "short" })}</span>
          <span className="font-display text-2xl font-semibold leading-none">{d.getDate()}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-semibold leading-snug text-forest group-hover:text-leaf">{title}</h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted"><Clock className="h-4 w-4 shrink-0 text-leaf" />{d.toLocaleString(loc, { weekday: "short", hour: "numeric", minute: "2-digit" })}</p>
          {e.location && <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><MapPin className="h-4 w-4 shrink-0 text-leaf" /><span className="truncate">{e.location}</span></p>}
          {e.isDemo && compact && <DemoBadge label={dict.common.demo} className="mt-2" />}
          {e.status === "cancelled" && <span className="mt-2 inline-block rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">{dict.status.cancelled}</span>}
        </div>
      </div>
    </Link>
  );
}
