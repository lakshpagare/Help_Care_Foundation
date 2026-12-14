import Link from "next/link";
import { MapPin } from "lucide-react";
import { Media } from "@/components/ui/Media";
import { ProgressBar } from "./ProgressBar";
import { DemoBadge } from "./DemoBadge";
import type { PublicProject } from "@/services/public-data";
import type { Dictionary } from "@/i18n";
import { formatINR } from "@/lib/money";
import { cn, lt } from "@/lib/utils";

const STATUS_STYLE: Record<string, string> = {
  upcoming: "bg-gold-100 text-forest-900", ongoing: "bg-leaf-100 text-forest", completed: "bg-forest text-white", paused: "bg-gray-100 text-gray-700",
};

export function ProjectCard({ p, locale, dict }: { p: PublicProject; locale: string; dict: Dictionary }) {
  const title = lt(p.title, locale);
  return (
    <Link href={`/${locale}/projects/${p.slug}`} className="group card flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative">
        <Media src={p.coverImage} alt={title} icon="HandHeart" tone="leaf" rounded={false} className="aspect-[16/10]" sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 100vw" />
        <div className="absolute left-4 top-4 flex gap-2">
          <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", STATUS_STYLE[p.status])}>{dict.status[p.status as keyof Dictionary["status"]] ?? p.status}</span>
          {p.isDemo && <DemoBadge label={dict.common.demo} />}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        {p.category && <span className="text-xs font-semibold uppercase tracking-wider text-gold-600">{lt(p.category.name, locale)}</span>}
        <h3 className="mt-1.5 font-display text-xl font-semibold leading-snug text-forest">{title}</h3>
        <p className="mt-2 line-clamp-2 flex-1 text-[15px] text-muted">{lt(p.summary, locale)}</p>
        {p.location && <p className="mt-3 flex items-center gap-1.5 text-sm text-muted"><MapPin className="h-4 w-4 text-leaf" />{p.location}</p>}
        {p.fundingGoal > 0 && (
          <div className="mt-4 border-t border-line pt-4">
            <div className="mb-2 flex justify-between text-sm"><span className="font-semibold text-forest">{formatINR(p.amountReceived)}</span><span className="text-muted">{dict.projects.goal}: {formatINR(p.fundingGoal)}</span></div>
            <ProgressBar value={p.amountReceived} max={p.fundingGoal} label={dict.projects.funded} />
          </div>
        )}
      </div>
    </Link>
  );
}
