import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function Breadcrumb({ items, light = true }: { items: { label: string; href?: string }[]; light?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className={light ? "h-3.5 w-3.5 text-white/50" : "h-3.5 w-3.5 text-muted"} aria-hidden="true" />}
            {it.href ? (
              <Link href={it.href} className={light ? "text-white/70 hover:text-white" : "text-muted hover:text-forest"}>{it.label}</Link>
            ) : (
              <span aria-current="page" className={light ? "text-gold" : "text-forest font-medium"}>{it.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
