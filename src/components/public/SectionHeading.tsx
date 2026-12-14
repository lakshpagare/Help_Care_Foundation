import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function SectionHeading({ eyebrow, title, subtitle, align = "center", light = false, action }: {
  eyebrow?: string; title: string; subtitle?: string; align?: "center" | "left"; light?: boolean; action?: ReactNode;
}) {
  return (
    <div className={cn("mb-10 flex flex-col gap-4 sm:mb-14", align === "center" ? "items-center text-center" : "items-start md:flex-row md:items-end md:justify-between")}>
      <div className={cn(align === "center" && "max-w-2xl")}>
        {eyebrow && (
          <span className={cn("eyebrow", light && "text-gold")}>
            <span className="h-px w-6 bg-current" aria-hidden="true" />
            {eyebrow}
          </span>
        )}
        <h2 className={cn("h-display mt-3 text-3xl leading-tight sm:text-4xl lg:text-[2.75rem]", light && "text-white")}>{title}</h2>
        {subtitle && <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", light ? "text-white/75" : "text-muted")}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
