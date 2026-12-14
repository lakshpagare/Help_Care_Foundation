import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export function DashboardStats({ items }: { items: { label: string; value: string; Icon: LucideIcon; href?: string; hint?: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {items.map(({ label, value, Icon, href, hint }) => {
        const inner = (
          <div className="card flex h-full flex-col gap-3 p-4 transition hover:shadow-lift sm:p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-leaf-50 text-leaf"><Icon className="h-5 w-5" /></span>
            <div><p className="font-display text-2xl font-semibold text-forest sm:text-[1.7rem]">{value}</p><p className="text-xs font-medium text-muted sm:text-sm">{label}</p>{hint && <p className="mt-0.5 text-[11px] text-muted/80">{hint}</p>}</div>
          </div>
        );
        return href ? <Link key={label} href={href}>{inner}</Link> : <div key={label}>{inner}</div>;
      })}
    </div>
  );
}
